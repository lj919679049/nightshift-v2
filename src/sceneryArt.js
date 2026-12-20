// Original signage and terrain. The selected biome reuses the same atlas space
// so a mobile device never needs four full sets of scenery textures at once.
export function biomeArt(id) {
  return ({tile,fill,ring,type,gradient,c,rand,pick})=>{
    const coast=id===1,snow=id===3;
    function line(x,y,X,Y,width,col){
      c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';
      c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
    }
    function grain(n,color,size=2) {
      for(let j=0;j<n;j++)fill(pick(color),rand()*512,rand()*512,size*rand()+1,size*.65);
    }
    tile('soil',0,0,512,512,()=>{
      fill(coast?'#fac28f':snow?'#b6d4ed':'#de854f',0,0,512,512);
      for(let n=0;n<1450;n++){
        const x=rand()*512,y=rand()*512,r=rand()*19;
        c.fillStyle=(rand()<.5?'#fff7d909':'#2d18320b');
        c.beginPath();c.ellipse(x,y,r*1.7,r*.47,rand()*.5,0,6.29);c.fill();
      }
      grain(23500,['#fff8ce28','#150a301a','#20042e10'],2.7);
    });
    tile('cliff',512,0,512,512,()=>{
      let y=0;
      while(y<512){
        const dh=5+rand()*34;
        fill(pick(['#e67943','#d36a39','#eb8042','#f38b4d','#d35a2c','#cc5d31']),0,y,512,dh+2);
        fill('#7b372c6f',0,y,512,1+rand()*5);
        fill('#ffc17c65',0,y+dh-3,512,2);
        for(let n=0;n<20;n++)fill('#ffca8230',rand()*512,y+rand()*dh,rand()*147,rand()*2);
        y+=dh;
      }
      for(let n=0;n<290;n++){
        const x=rand()*512,y=rand()*512,dy=rand()*118;
        fill(gradient(x,y,x,y+dy,['#5b16252b','#55172601']),x,y,rand()*6,dy);
      }
      grain(13800,['#661c2d23','#fff29e29']);
    });
    tile('glass',0,512,512,512,()=>{
      fill('#653b59',0,0,512,512);
      for(let row=0;row<8;row++){
        const y=row*64;
        for(let j=0;j<10;j++){
          const x=j*51.2;
          const lit=rand()<.33;
          fill(gradient(x,y,x+25,y+64,lit?['#ffc770','#ffa15e','#7c4957']:['#da8794','#8d6f92','#33466d']),x+2,y+3,48,56);
          fill(lit?'#fff1af':'#f2a095',x+8,y+5,33,3);
          fill('#302347a6',x+22,y+3,3,54);fill('#301b38a6',x+2,y+41,48,3);
          if(rand()<.5)fill('#b47c808b',x+4,y+4,rand()*17,52);
        }
        fill('#ffb593',0,y+59,512,5);fill('#ffc6c4',0,y+55,512,2);
      }
    });
    tile('water',512,512,512,512,()=>{
      fill('#4e859a',0,0,512,512);
      for(let i=0;i<6800;i++){
        const x=rand()*512,y=rand()*512;
        fill(pick(['#ffbd866a','#ef92ab4b','#2039765a','#7bebe37c','#ffecbf85']),x,y,1+rand()*29,rand()*2);
      }
    });
    tile('fir',1024,0,512,1024,()=>{
      // Layered snow-covered spruce. The lower canopy is dark so the
      // silhouette reads against snow even without a directional light.
      c.translate(256,0);
      line(0,65,0,1017,15,'#322641');line(-7,54,-7,1016,5,'#526380');
      for(let i=30;i>0;i--){
        const y=36+i*25.2,w=9+i*7.4;
        for(const side of [-1,1,rand()<.5?-1:1]) {
          const extent=side*w*(.57+rand()*.44),rise=12+rand()*25+i*2;
          line(0,y,extent,y+rise,8,'#183453');
          for(let j=0;j<48;j++){
            const t=rand(),x=extent*t,h=y+rise*t*(1.38-.38*t),branch=9+rand()*23;
            line(x,h-3,x+side*(branch*.48),h+branch,4,pick(['#193657','#142e4d','#255273']));
            line(x,h-7,x+side*(branch*.35),h+7,6,pick(['#23456c','#457090','#31618a']));
          }
          for(let j=0;j<23;j++){
            const t=j/23,x=extent*t,h=y+rise*t*(1.38-.38*t)-5;
            if(rand()>.2){
              ring('#5c8bad',x,h,4+rand()*9);
              ring(pick(['#88b3d5','#9cc9df','#7eabcc','#add4ef']),x,h-5,2+rand()*7);
            }
          }
        }
      }
      line(0,9,0,65,7,'#3e7190');
    });
    tile('frond',1536,0,512,256,()=>{
      for(let j=0;j<240;j++){
        const t=j/240,x=t*512,y=123+(t-.48)*17;
        const span=Math.pow(Math.sin(t*Math.PI),.65)*(68+rand()*49);
        for(const d of [-1,1])line(x,y,x+span*(.29+t*.4),y+d*span,rand()*4+1,pick(['#325a50','#396054','#255052','#5b754f','#84a354']));
      }
      line(2,116,503,135,5,'#988955');
    });
    tile('timber',1536,256,512,256,()=>{
      for(let j=0;j<256;j+=19){
        fill(pick(['#704251','#5c3848','#905345','#79504d']),0,j,512,20);
        fill('#c77b4a',0,j,512,2);fill('#371f3c',0,j+16,512,3);
      }
      for(let j=0;j<870;j++)fill('#2c153c28',rand()*512,rand()*256,rand()*104,2);
    });
    tile('shrub',1536,512,256,256,()=>{
      for(let i=0;i<160;i++){
        let a=(rand()-.5)*2.8,h=34+rand()*100;
        line(128,239,128+Math.sin(a)*h*.91,234-h*Math.cos(a)*1.65,1+rand()*5,pick(['#b1964c','#bc7d36','#88763b','#e8a959','#847541']));
      }
    });
    tile('pineWindow',1792,512,256,256,()=>{
      fill('#3a263b',0,0,256,256);
      fill(gradient(0,0,0,256,['#ff9e44','#fff3af','#ef8041']),14,14,228,228);
      fill('#8a453e',122,7,12,242);fill('#8a453e',7,104,242,11);
      fill('#9a513908',18,32,216,45);
      for(let j=0;j<44;j++)fill('#b0463227',rand()*230+10,199+rand()*16,17,29);
    });
    tile('ice',1536,768,512,256,()=>{
      fill(gradient(0,0,0,256,['#bbefff','#50a9df','#4b80c0','#275095']),0,0,512,256);
      for(let i=0;i<70;i++){
        const x=rand()*512,sz=rand()*62+6;
        c.fillStyle=pick(['#cbeaff25','#e0ffff30','#15549d35','#28528d3e']);
        c.beginPath();c.moveTo(x,0);c.lineTo(x+sz,0);c.lineTo(x+sz*.44,61+rand()*228);c.fill();
        line(x,0,x+sz*.44,192,1,'#86eaff4d');
      }
    });
    const labels=[
      ['SUNSET  BAY','落 日 海 岸', '#e44170','#ffefb9'],['SUNSET','B E A C H   C L U B','#183663','#ffd17c'],
      ['MARINA','S U I T E S','#008a9a','#fff4c9'],['SOL  •  78','O C E A N   H O T E L','#ffc15c','#752c53'],
      ['PARADISE','V I L L A S','#9e315c','#ffde87'],['LAGOON','B A R   &   G R I L L','#13586e','#8bffe8'],
      ['RED  ROCK','赤 岩 峡 谷','#882829','#ffdd79'],['GAS  •  24','F U E L    S T A T I O N','#ee4625','#ffefc1'],
      ['CANYON','R O U T E   0 3','#2e674e','#ffefc3'],['MOTEL','R O A D S I D E','#b2352a','#ffdda5'],
      ['AURORA','极 光 雪 岭','#25325c','#74fcfa'],['ALPINE','M O U N T A I N   I N N','#803653','#f8e598'],
      ['SNOW   PARK','S K I    R E S O R T','#324975','#ddf3ff'],['ICE   CAVE','冰 川 隧 道','#136290','#baffff'],
      ['NORTH','S U M M I T','#334f64','#ffdf7c'],['VISTA','S C E N I C   R O U T E','#71506b','#ffda95']
    ];
    for(let i=0;i<labels.length;i++)tile('sign'+i,(i%4)*512,1024+(i>>2)*96,512,96,()=>{
      const [title,sub,bg,fg]=labels[i];
      fill(bg,0,0,512,96);fill(fg,0,4,512,3);fill(fg,0,90,512,3);
      type(title,fg,256,38,54,467);type(sub,fg,256,75,17,450);
      for(const x of [38,474])type('✦',fg,x,53,28,40);
    });
  };
}
