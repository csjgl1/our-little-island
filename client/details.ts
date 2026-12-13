import {sheet,g,rect,oval,wood,ink,cream,box,flower,line,icon,place,heart,use} from './art'
export function logo(canvas:HTMLCanvasElement){
 use(canvas.getContext('2d')!)
 const label=sheet(272,82,()=>{
 g.font='800 43px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
 g.textAlign='center';g.textBaseline='middle'
 for(const [i,c] of [...'我们的岛屿'].entries()){
 g.fillStyle='#fffdea';g.fillText(c,44+i*46,33+Math.abs(i-2)*2)
 }
 const data=g.getImageData(0,0,272,82)
 for(let i=3;i<data.data.length;i+=4)data.data[i]=data.data[i]>88?255:0
 g.putImageData(data,0,0)
 })
 function stamp(c:string,r:number,dy:number){
 const tinted=sheet(272,82,()=>{g.drawImage(label,0,0);g.globalCompositeOperation='source-in';rect(0,0,272,82,c)})
 for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(i*i+j*j<=r*r+1)g.drawImage(tinted,i,dy+j)
 }
 stamp('#75402e',4,4);stamp('#75402e',4,0);stamp('#c77336',2,3);stamp('#ffcf72',0,1);g.drawImage(label,0,0)
 place(128,10,1,()=>{line(6,2,7,6,wood,2);oval(2,-2,6,4,wood);oval(13,-4,6,4,wood);oval(2,-2,5,3,'#9bda39');oval(13,-4,5,3,'#52bd57');rect(-1,-4,5,1,'#e6ff91');rect(11,-6,5,1,'#b1f55e')})
 for(const x of [12,260]){rect(x-4,31,9,3,cream);rect(x-1,27,3,11,cream);rect(x-1,31,3,3,'#ffca4a')}
 const phrase='OUR LITTLE ISLAND'
 g.textAlign='center';g.textBaseline='middle';g.font='900 11px Verdana, sans-serif'
 for(const [i,c] of [...phrase].entries()){const x=136+(i-8)*9
 g.lineWidth=2.5;g.lineJoin='round';g.strokeStyle='#724531';g.strokeText(c,x,73);g.fillStyle=cream;g.fillText(c,x,73)}
 heart(50,72);heart(222,72)
}
const images:Record<string,string>={}
export function img(name:string){
 if(!images[name])images[name]=sheet(24,24,()=>{if(name.startsWith('decor'))decor(+name.slice(5));else icon(name,12,12)}).toDataURL()
 return '<img alt="" src="'+images[name]+'">'
}
function decor(n:number){
 if(n===0){box(3,5,18,16,wood);box(4,4,16,12,cream);box(6,5,12,4,'#ffdda8');box(4,11,16,8,'#ee6953');rect(4,11,16,2,cream);heart(12,15)}
 if(n===1){box(5,7,14,15,wood);box(4,3,16,12,'#59ba82');box(3,12,18,7,'#9ccc73');for(const x of [2,18])box(x,10,4,9,'#55a462')}
 if(n===2){box(7,13,10,8,'#c96d42');box(6,12,12,3,'#ed975d');for(let j=0;j<3;j++)place(7+j*5,7+j%2*3,1.5,()=>flower(0,0,'#ffbf2f'))}
 if(n===3){for(const x of [6,16])box(x,12,2,9,wood);oval(12,11,10,7,ink);oval(12,9,10,7,'#ffa356');oval(12,8,9,6,'#ffd78d');flower(12,6,'#ff7351')}
 if(n===4){oval(12,20,6,2,wood);box(11,9,2,10,'#f4a651');oval(12,9,8,7,'#ef8844');oval(12,9,7,6,'#ffe779');rect(6,9,13,3,cream)}
 if(n===5){box(3,4,18,17,wood);for(const y of [5,13]){box(4,y,16,6,'#df7350');rect(11,y+2,3,2,cream)}}
}
let ctx:AudioContext|undefined,beat=0,active=false
function tone(midi:number,vol=.045,duration=.5,delay=0,type:OscillatorType='sine'){
 if(!ctx||!active)return
 const start=ctx.currentTime+delay,o=ctx.createOscillator(),gain=ctx.createGain()
 o.type=type;o.frequency.value=440*2**((midi-69)/12)
 gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(vol,start+.015);gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
 o.connect(gain).connect(ctx.destination);o.start(start);o.stop(start+duration)
}
export function sound(on:boolean){ctx??=new AudioContext();void ctx.resume();active=on;if(on)chime('!')}
export function chime(msg=''){
 if(msg.includes('灰')||msg.includes('袜')){tone(56,.05,.22,0,'triangle');tone(46,.06,.37,.15,'triangle')}
 else {tone(76,.05,.22);if(msg){tone(81,.05,.4,.09);tone(85,.04,.5,.18)}}
}
setInterval(()=>{
 if(!active||document.hidden)return
 const base=[60,55,57,53][Math.floor(beat/8)],notes=[76,0,79,81,0,79,74,0,71,74,0,76,0,74,0,67,69,0,72,76,79,0,76,0,74,72,0,69,0,67,69,72]
 if(beat%4===0)tone(base-12,.038,1.7)
 tone(base+[0,7,beat>=16&&beat<24?3:4,7][beat%4],.016,.8,.03,'triangle')
 if(notes[beat])tone(notes[beat],.025,.85)
 beat=(beat+1)%32
},320)
