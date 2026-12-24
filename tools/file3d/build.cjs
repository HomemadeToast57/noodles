// Builds web/file3d.js, the only part of the site that uses Three.js (0.186.1, MIT, no dependencies).
// NODE_PATH=<folder with webpack> node tools/file3d/build.cjs <unpacked three package>
const path=require('node:path'),webpack=require('webpack'),three=path.resolve(process.argv[2])
webpack({mode:'production',entry:path.join(__dirname,'scene.js'),experiments:{outputModule:true},
 output:{path:path.join(__dirname,'../../web'),filename:'file3d.js',library:{type:'module'},environment:{module:true}},
 resolve:{alias:{three$:path.join(three,'build/three.module.js')}},performance:{hints:false},target:'es2022',
 optimization:{minimizer:[new(require('terser-webpack-plugin'))({extractComments:false,terserOptions:{format:{comments:/@license/}}})]}
},(e,s)=>{if(e||s.hasErrors()){console.error(e||s.toString({all:false,errors:true}));process.exit(1)}console.log(s.toString({all:false,assets:true}))})
