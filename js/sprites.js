/* PIXEL HEROES - ข้อมูลตัวละคร (CH) สถานะ และตัววาดสไปรต์พิกเซล ใช้ร่วมกันระหว่างหน้า Title และตัวเกม (ย้ายมาจาก game.js ไม่เปลี่ยนค่า) */
const RC={R:'#4af',SR:'#c6f',SSR:'#fc3',SSRP:'#f6c'},RM={R:1.3,SR:1.8,SSR:2.5,SSRP:3.5},rn=r=>r=='SSRP'?'SSR+':r,RO={SSRP:0,SSR:1,SR:2,R:3};
const RN={w:'นักรบ',a:'นักธนู',m:'จอมเวท',h:'นักบวช',s:'ลอบสังหาร'};
const RB={w:[220,16,.9],a:[130,22,1.1],m:[120,24,.9],h:[150,12,1],s:[140,26,1.2]};
// [ชื่อ,ระดับ,อาชีพ,สีผม,สีผิว,สีเสื้อ,สีเข้ม,ทรงผม(0ธรรมดา1ยาว2ตั้ง),อาวุธ,สีอาวุธ]
const CH=[
['🗡️นินจาผมเหลือง','R','s','#ffd21a','#f4cfa0','#f08a1a','#1a3a8a','2','sword','#ddd'],
['🗡️ดาบฟ้าผมดำ','SR','s','#10101c','#f4dcc4','#1a2a5a','#c8ccd8','2','sword','#9cf'],
['💚หมอผมชมพู','R','h','#ff9ec4','#fbe0d0','#d8284a','#333a50','1','none','#fff'],
['🗡️นินจาออร่าทอง','SSRP','s','#ffc61a','#f4cfa0','#e8650f','#2a2a3a','2','none','#ffe36a'],
['⚔️นักรบขวานเกราะแดง','SSR','w','#15101a','#e8c0a0','#a01c24','#2a2a2a','2','axe','#99a'],
['🔮จอมเวทผมส้มชุดดำ','SSR','m','#e8782a','#f0c8a8','#14141c','#8a1a1a','2','staff','#f55'],
['🗡️นักฆ่าผมยาวชุดดำ','SSR','s','#14101c','#f0d0b8','#18181f','#a01c28','1','sword','#f66'],
['🔮จอมเวทผมขาว','SR','m','#f4f4ff','#e8b890','#2a7a4a','#a02020','1','staff','#8f8'],
['⚔️นักสู้ผ้าพันคอเหลือง','SR','w','#14101a','#f0c8a0','#c8283a','#2a58c0','0','none','#f55','scarf:#e8c050'],
['🔮นักสู้ไฟผ้าคาดแดง','SSR','m','#14101a','#f0c8a0','#f0c8a0','#2a3a8a','0','none','#f93','bandana:#e0381a'],
['⚔️สุภาพบุรุษหมวกสูง','R','w','#d8d8e8','#f4d4b0','#4a2a6a','#2a1a3a','0','sword','#aac','tophat:#4a2a6a'],
['🔮จอมเวทผมม่วง','SR','m','#b070ff','#fbe0d0','#2ab0a0','#e8e8f0','1','staff','#8cf'],
['🗡️ดาบคู่ผมเขียว','SSR','s','#20c0a0','#e8b890','#1f4a3a','#3a2a1a','2','sword','#cfe','','#2a6a4a'],
['🗡️ดาบผมแดงผ้าคลุม','SR','s','#8a1a3a','#f0d0b8','#e8e0d0','#4a3a2a','1','sword','#d8d8e8','cape:#14141f']
].map((a,i)=>({id:i,n:a[0],r:a[1],role:a[2],hair:a[3],skin:a[4],cloth:a[5],dark:a[6],hs:+a[7],w:a[8],wc:a[9],acc:a[10]||'',eye:a[11]||'#1b1b2e'}));
const stat=(c,s)=>{const b=RB[c.role],m=RM[c.r]*(1+.3*(s-1));return{hp:Math.round(b[0]*m),atk:Math.round(b[1]*m),spd:b[2]}};
const zip='CCCCCCCDDCCCCCCC';
const TPL=["......HHHHHHHHHHHH......","....HHHHHHHHHHHHHHHH....","...HHHHHHHHHHHHHHHHHH...","..HHHHHHHHHHHHHHHHHHHH..","..HHHHHHHHHHHHHHHHHHHH..","..HHHHSSSSSSSSSSSSHHHH..","..HHHSSSSSSSSSSSSSSHHH..","..HHSSSSSSSSSSSSSSSSHH..","..HHSSWESSSSSSSSWESSHH..","..HHSSEESSSSSSSSEESSHH..","...HSSSSSSSSSSSSSSSSH...","....SSSSSSSMMSSSSSSS....",".....SSSSSSSSSSSSSS.....","......SSSSSSSSSSSS......","........SSSSSSSS........",
"....CCCCCCCCCCCCCCCC....","...CCCCCCCCCCCCCCCCCC...",...Array(5).fill('..CC'+zip+'CC..'),'..SS'+zip+'SS..','..SS'+'DDDDDDDDDDDDDDDD'+'SS..',
"....DDDDDDDDDDDDDDDD....","....DDDDDDDDDDDDDDDD....","....DDDDDDD..DDDDDDD....",...Array(3).fill("....DDDDDD....DDDDDD...."),"...BBBBBBB....BBBBBBB...","...BBBBBBB....BBBBBBB..."];
const cache={};
const sh=(col,n)=>{let h=col.slice(1);if(h.length==3)h=[...h].map(x=>x+x).join('');const v=parseInt(h,16),f=q=>Math.max(0,Math.min(255,q+n)).toString(16).padStart(2,'0');return '#'+f(v>>16)+f((v>>8)&255)+f(v&255)};
function spr(c,sc){const f=sc/2,k=c.id+'_'+f;if(cache[k])return cache[k];
const W=40,H=36,sm=document.createElement('canvas');sm.width=W;sm.height=H;const x=sm.getContext('2d');
const P=(a,b,col,w=1,h=1)=>{x.fillStyle=col;x.fillRect(a+8,b+4,w,h)};
const M={H:c.hair,S:c.skin,E:c.eye||'#1b1b2e',W:'#fff',M:'#a0504a',C:c.cloth,D:c.dark,B:'#2a1c1c'};
TPL.forEach((r,y)=>[...r].forEach((ch,i)=>{if(ch!='.')P(i,y,(ch=='H'&&(i+y)%4==0)?sh(c.hair,-28):(ch=='C'&&(i*2+y)%7==0)?sh(c.cloth,-22):M[ch])}));
if(c.hs==1){P(2,8,c.hair,2,18);P(20,8,c.hair,2,18)}
if(c.hs==2)[3,7,11,15,19].forEach(a=>{P(a,-2,c.hair,3,3);P(a+1,-4,c.hair,1,2)});
const w=c.w,k2=c.wc;
P(7,1,sh(c.hair,45),5,1);P(9,2,sh(c.hair,30),4,1);P(6,5,sh(c.skin,-45),12,1);P(7,10,'#f0a0a0',2,1);P(15,10,'#f0a0a0',2,1);P(11,23,'#e8c84a',2,1);P(4,17,sh(c.cloth,-35),2,5);P(18,17,sh(c.cloth,-35),2,5);P(6,7,sh(c.hair,-25),3,1);P(15,7,sh(c.hair,-25),3,1);P(8,15,sh(c.cloth,45),8,1);P(2,21,sh(c.dark,30),2,1);P(20,21,sh(c.dark,30),2,1);P(4,30,'#4a3a3a',5,1);P(15,30,'#4a3a3a',5,1);P(8,13,sh(c.skin,-35),8,1);P(11,10,sh(c.skin,-30),2,1);if(c.cloth==c.skin){P(8,18,sh(c.skin,-35),8,1);P(8,20,sh(c.skin,-35),8,1);P(11,17,sh(c.skin,-35),2,5)}if(c.id===2)P(4,3,'#ff4a6a',16,1);if(c.id===3){P(6,7,'#d03020',2,1);P(16,7,'#d03020',2,1)}
const[ak,ac]=(c.acc||'').split(':');
if(ak=='tophat'){P(7,-4,ac,10,4);P(3,0,ac,18,2);P(7,-1,'#e8d8a8',10,1)}
if(ak=='bandana'){P(3,2,ac,18,2);P(-1,3,ac,5,1)}
if(ak=='scarf'){P(6,14,ac,12,2);P(15,16,ac,2,4)}
if(ak=='cape'){P(1,15,ac,2,14);P(21,15,ac,2,14)}
if(c.id===0){P(2,5,'#7d8492',20,2);P(8,4,'#d7dbe6',8,4);P(10,5,'#8a90a0',4,2);P(-2,6,'#111',5,1);P(-3,8,'#111',5,1);P(-1,10,'#111',4,1)}
if(w=='sword'&&c.id!==0){P(22,4,k2,2,18);P(20,22,'#a63',6,2);P(22,24,'#642',2,4)}
if(w=='staff'){P(23,4,'#8a5a2a',2,28);P(22,-1,k2,5,5);P(23,0,'#fff',2,2)}
if(w=='bow'){[[22,6],[24,8],[25,10],[25,13],[25,16],[25,19],[24,22],[22,24]].forEach(p=>P(p[0],p[1],'#a63',2,3));P(22,8,'#fff',1,16)}
if(w=='axe'){P(23,6,'#642',2,26);P(24,4,k2,5,8);P(28,3,k2,2,10)}
const d=x.getImageData(0,0,W,H),s=d.data,o=new Uint8ClampedArray(s.length);o.set(s);
const A=(i,j)=>i<0||j<0||i>=W||j>=H?0:s[(j*W+i)*4+3];
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const p=(j*W+i)*4;
if(s[p+3]){let m=0;if(!A(i,j-1))m=34;else if(!A(i+1,j)||!A(i,j+1))m=-34;else if(!A(i-1,j))m=16;
for(let q=0;q<3;q++)o[p+q]=Math.max(0,Math.min(255,s[p+q]+m))}
else if(A(i-1,j)||A(i+1,j)||A(i,j-1)||A(i,j+1)){const n=A(i-1,j)?p-4:A(i+1,j)?p+4:A(i,j-1)?p-W*4:p+W*4;o[p]=s[n]*.32|0;o[p+1]=s[n+1]*.3|0;o[p+2]=s[n+2]*.38|0;o[p+3]=255}}
x.putImageData(new ImageData(o,W,H),0,0);
const b=document.createElement('canvas');b.width=W*f;b.height=H*f;const y2=b.getContext('2d');y2.imageSmoothingEnabled=false;y2.drawImage(sm,0,0,W*f,H*f);
return cache[k]=b}
const VG=(()=>{const b=document.createElement('canvas');b.width=800;b.height=400;const x=b.getContext('2d'),r=x.createRadialGradient(400,210,180,400,210,520);r.addColorStop(0,'rgba(0,0,0,0)');r.addColorStop(1,'rgba(10,0,10,.6)');x.fillStyle=r;x.fillRect(0,0,800,400);return b})();
const BG=(()=>{const b=document.createElement('canvas');b.width=200;b.height=100;const x=b.getContext('2d');
const R=(a,c,w,h,col)=>{x.fillStyle=col;x.fillRect(a,c,w,h)};
['#1a0a24','#2a0c2c','#3c1032','#54163a','#7a2040','#a03040','#c8503c'].forEach((c,i)=>R(0,i*9,200,10,c));
for(let i=0;i<30;i++)R((i*53)%200,(i*17)%40,1,1,'#ffe9c8');
for(let j=-12;j<=12;j++)for(let i=-12;i<=12;i++)if(i*i+j*j<=144)R(150+i,20+j,1,1,(i+4)*(i+4)+(j-3)*(j-3)<100?'#ffe9b0':'#e8c88a');
x.fillStyle='#3a1236';x.beginPath();x.moveTo(0,64);for(let i=0;i<=200;i+=8)x.lineTo(i,48+((i*7)%23));x.lineTo(200,64);x.fill();
const pg=(cx,base,n)=>{for(let i=0;i<n;i++){const w=44-i*8,y=base-i*14;R(cx-w/2+4,y-10,w-8,10,'#4a1a3a');R(cx-w/2,y-12,w,3,'#1a0820');R(cx-w/2-2,y-13,2,2,'#1a0820');R(cx+w/2,y-13,2,2,'#1a0820');R(cx-3,y-8,2,5,'#ffb347');R(cx+1,y-8,2,5,'#ffb347')}};
pg(40,66,4);pg(165,66,3);
R(0,63,200,2,'#2a0e18');R(0,65,200,35,'#7a3020');
for(let y=65,h=3,r=0;y<100;y+=h,h++,r++){R(0,y,200,1,'#5c2418');for(let k=(r%2)*h;k<200;k+=h*3)R(k,y,1,h,'#6a2a1c');R(0,y+1,200,1,'#8c3e26')}
[20,75,125,185].forEach((lx,i)=>{x.globalAlpha=.13;x.fillStyle='#ffa040';x.beginPath();x.arc(lx,52,14,0,7);x.fill();x.globalAlpha=1;R(lx,38,1,8,'#222');R(lx-3,46,7,10,'#e03020');R(lx-2,47,5,8,'#ff8a3a');R(lx-3,46,7,1,'#401');R(lx-3,55,7,1,'#401')});
return b})();
const img=(c,sc=3)=>spr(c,sc>2?4:2).toDataURL();
