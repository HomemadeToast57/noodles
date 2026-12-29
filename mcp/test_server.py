"""End-to-end stdio tests against the real MCP SDK. Pass --http to test a local static server."""
import asyncio
import base64
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import shutil
from zipfile import ZipFile
import sys
from tempfile import TemporaryDirectory
import threading

from mcp import Client,StdioServerParameters

ROOT=Path(__file__).resolve().parent
CONFIG=json.loads((ROOT/'sources.json').read_text())

def client(config=None):
    args=[str(ROOT/'server.py')]
    if config:args+=['--config',str(config)]
    return Client(StdioServerParameters(command=sys.executable,args=args),read_timeout_seconds=20)

async def invoke(c,name,**args):
    result=await c.call_tool(name,args)
    assert not result.is_error,result.content
    return result.structured_content

async def check_main():
    async with client() as c:
        tools=(await c.list_tools()).tools
        assert {t.name for t in tools}=={'list_repositories','search_noodles','preview_noodle','resolve_noodle'}
        stats=await invoke(c,'list_repositories')
        assert stats['unique_emoji']==1829,stats
        for alias,variant in (('jammies-dog','gif'),('blob_smiley','png'),('party_blob','gif'),('alert','gif'),
                              ('meow-party','gif'),('party-blob','gif'),
                              ('partyparrot','gif'),('meow_party','gif'),('meow_popcorn','png'),('facepalm','gif'),
                              ('typing','gif'),('lgtm','gif'),('openapi','png'),('goat','gif'),('taco','png')):
            hit=(await invoke(c,'search_noodles',query=alias))['results'][0]
            assert hit['shortcode']==f':{alias}:'
            resolved=await invoke(c,'resolve_noodle',key=hit['key'],platform='slack')
            assert resolved['variant']==variant and resolved['provenance']['sha256']
        print('Sample repositories:',stats['repositories'])
        match=await invoke(c,'search_noodles',query='we just shipped a release',platform='slack')
        item=match['results'][0]
        assert item['shortcode']==':ship-it:'
        k=item['key']
        assert (await invoke(c,'search_noodles',query=':noodleshipit:'))['results'][0]['key']==k
        assert (await invoke(c,'search_noodles',query='*',limit=4))['next_offset']==4
        assert not (await invoke(c,'search_noodles',query='*',license_id='NOT-PRESENT'))['results']
        assert (await c.call_tool('resolve_noodle',{'key':'ship-it'})).is_error
        picture=await c.call_tool('preview_noodle',{'key':k})
        assert base64.b64decode(picture.content[1].data).startswith(b'\x89PNG')
        for target,mode,expected in [('slack','smooth','gif'),('linear','compact','gif'),
                    ('ios','smooth','gif'),('android','smooth','webp'),('windows','still','png'),
                    ('web','smooth','webp'),('web','vector','svg'),('slack','vector','gif'),('web','compact','gif'),('web','still','png')]:
            r=await invoke(c,'resolve_noodle',key=k,platform=target,motion=mode)
            assert r['variant']==expected and r['installed_name'] is None
            asset=await c.read_resource(r['resource_uri'])
            data=base64.b64decode(asset.contents[0].blob)
            assert hashlib.sha256(data).hexdigest()==r['sha256']
            with ZipFile(r['noodle_path']) as archive:
                assert data==archive.read({'png':'static.png','gif':'fallback.gif','webp':'animated.webp','svg':'animated.svg'}[expected])
        print('Search, pagination, platform selection, still preview and exact MCP resources OK')

async def check_cross(tmp):
    src=ROOT/next(iter(CONFIG['repositories'].values()))
    idx=json.loads((src/'index.json').read_text())
    file=idx["noodles"][0]
    name=file.removesuffix(".noodle")
    key=hashlib.sha256((src/file).read_bytes()).hexdigest()+'#'+name
    for alias in ['original','mirror','other','invalid','empty']:
        folder=tmp/alias
        shutil.copytree(src,folder)
        if alias=='other':
            with ZipFile(src/file) as z,ZipFile(folder/file,'w') as output:
                for path in z.namelist():
                    raw=z.read(path)
                    if path=="manifest.json":raw=json.dumps({**json.loads(raw),"alt":"Second version"}).encode()
                    output.writestr(path,raw)
        if alias in ('invalid','empty'):
            (folder/'index.json').write_text(json.dumps({**idx,'noodles':['../outside.noodle'] if alias=='invalid' else []}))
    cfg=tmp/'config.json'
    cfg.write_text(json.dumps({'repositories':{x:x for x in ('original','mirror','other','invalid','offline','empty')},
            'workspaces':{'team':{'platform':'slack','installed':{key:'teamdance'}}}}))
    async with client(cfg) as c:
        r=await invoke(c,'search_noodles',query=name)
        hits=[h for h in r['results'] if h['shortcode']==':'+name+':']
        assert len(hits)==2 and hits[0]['key']!=hits[1]['key']
        assert set(r['warnings'])=={'offline','invalid'}
        assert any(h['repositories']==['original','mirror'] for h in hits)
        scoped=await invoke(c,'search_noodles',query=name,repositories=['other'])
        assert all('other' in h['repositories'] for h in scoped['results'])
        r=await invoke(c,'search_noodles',query='*',workspace='team',platform='slack',installed_only=True)
        assert r['total']==1 and r['results'][0]['installed_name']=='teamdance'
        (tmp/'original'/file).write_bytes(b'changed since import')
        m=await invoke(c,'resolve_noodle' ,key=key,workspace='team',platform='slack')
        assert m['workspace_shortcode']==':teamdance:' and m['source']=='mirror'
        print('Duplicate IDs, broken sources, tampered binary, mirror recovery and installed alias OK')

async def check_http():
    log=[]
    src=ROOT/next(iter(CONFIG['repositories'].values()))
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self,*a,**kw):super().__init__(*a,directory=str(src),**kw)
        def log_message(self,*a):pass
        def do_GET(self):
            log.append(self.path)
            super().do_GET()
    with TemporaryDirectory() as temp,ThreadingHTTPServer(('127.0.0.1',0),Handler) as srv:
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        try:
            remote=f'http://127.0.0.1:{srv.server_port}/index.json'
            path=Path(temp)/'remote.json'
            path.write_text(json.dumps({'repositories':{'remote':remote}}))
            async with client(path) as c:
                result=await invoke(c,'search_noodles',query='dance')
                assert log[0]=='/index.json' and all(x.endswith('.noodle') and '?' not in x for x in log[1:])
                first=result['results'][0]
                r=await invoke(c,'resolve_noodle',key=first['key'],platform='linear')
                assert log[-1].endswith('.noodle') and r['noodle_url'].startswith('http://127.0.0.1:')
                assert r['noodle_path'] is None
                print('Loopback catalog OK. Search terms stayed local.')
        finally:
            srv.shutdown()

async def main():
    await check_main()
    with TemporaryDirectory() as tmp:await check_cross(Path(tmp))
    if '--http' in sys.argv:await check_http()

if __name__=='__main__':asyncio.run(main())
