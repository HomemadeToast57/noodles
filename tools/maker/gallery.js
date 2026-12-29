// Gallery exports start with the same Core import as the standalone Maker.
if(window!==window.parent)window.encodeGalleryFile=async blob=>{
 const item=await unpack(await bytesOf(blob))
 const result=await slackExport(item,new AbortController().signal)
 return new Blob([result.data],{type:'image/'+result.ext})
}
