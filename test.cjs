// Run with Node.js from the extracted project. No packages needed.
const fs=require('node:fs')
const source=fs.readFileSync(__dirname+'/vivaldi-studio.js','utf8')
new Function(source)
const logic=source.slice(source.indexOf('function grid('),source.indexOf('function start()'))
const {grid,stacks,normalize,preference,sendPreference}=new Function(logic+'\nreturn {grid,stacks,normalize,preference,sendPreference}')()
let cases=0
function check(ok,label){if(!ok)throw Error(label)}
for(let n=1;n<=60;n++){
  for(let w=48;w<400;w++){
    for(let rows=0;rows<=12;rows++){
      const cols=grid(n,w,{rows,min:48,gap:6})
      check(cols>=1&&cols<=n&&cols*54-6<=w,'tile width')
      if(rows)check(cols===Math.min(Math.floor((w+6)/54),Math.ceil(n/rows)),'fixed rows')
      cases++
    }
  }
}
function tab(id,group,workspaceId=1,windowId=1){
  return {id,windowId,active:id===1,vivExtData:JSON.stringify({group,workspaceId,groupTitle:'Work'})}
}
const data=[tab(1,'a'),tab(2,'a'),tab(3,'b'),tab(4,'a',2),tab(5,'a',1,2),{vivExtData:'{'}]
let g=stacks(data)
check(g.length===1&&g[0].tabs.length===2&&g[0].title==='Work','stack scope')
check(!stacks([]).length,'empty')
check(!stacks(data.slice(1)).length,'no active tab')
check(normalize(null).enabled,'default settings')
check(normalize({rows:3000}).rows===12,'max rows')
check(normalize({layout:'invalid'}).layout==='Classic','bad layout')
check(normalize({gap:NaN}).gap===6,'bad number')
check(!normalize({folders:false}).folders,'boolean')
console.log(cases+' layout checks and 8 stack/settings checks passed')

async function bridge(){
  let output=''
  const handle={
    getFile:async()=>({name:'backdrop.txt',size:7,text:async()=>'VS1:1:0'}),
    createWritable:async()=>({write:async s=>{output=s},close:async()=>{}})
  }
  for(const [i,material] of ['Original','Acrylic','Mica','Mica Alt'].entries()){
    for(const customFrame of [true,false]){
      await sendPreference(handle,normalize({material,customFrame}))
      check(output==='VS1:'+i+':'+Number(customFrame),'bridge')
    }
  }
  check(preference(normalize({enabled:false}))==='VS1:0:0','restore')
  handle.getFile=async()=>({name:'backdrop.txt',size:7,text:async()=>'private'})
  let refused=false
  try{await sendPreference(handle,normalize({}))}catch{refused=true}
  check(refused,'refuse invalid files')
  console.log('10 backdrop checks passed')
}
bridge().catch(e=>{console.error(e);process.exitCode=1})
