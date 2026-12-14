/* Казахские мотивы для игры: флаг Республики Казахстан и орнамент «қошқар мүйіз».
   Рисуется на canvas (используется и в 2D-интерфейсе, и как текстуры 3D-сцены). Автор игры: Сагидуллина Надежда Юрьевна. */
(function(){
var KZ={BLUE:'#00AFCA',GOLD:'#FEC50C'};
/* мотив «бараньи рога»: центр (cx,cy), размер s */
KZ.motif=function(ctx,cx,cy,s,color,lw){
  ctx.save();ctx.translate(cx,cy);ctx.scale(s,s);ctx.strokeStyle=color;ctx.lineWidth=(lw||0.12);ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(0,0.5);ctx.lineTo(0,0.02);
  ctx.bezierCurveTo(0,-0.38,-0.48,-0.42,-0.5,-0.06);ctx.bezierCurveTo(-0.52,0.2,-0.22,0.24,-0.2,0.02);
  ctx.moveTo(0,0.02);ctx.bezierCurveTo(0,-0.38,0.48,-0.42,0.5,-0.06);ctx.bezierCurveTo(0.52,0.2,0.22,0.24,0.2,0.02);
  ctx.stroke();ctx.restore();
};
/* горизонтальная орнаментальная лента */
KZ.band=function(ctx,x,y,w,h,fg,bg,border){
  ctx.save();if(bg){ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);}
  var s=h*0.62,step=h*0.95;for(var cx=x+step/2;cx<x+w+step;cx+=step){KZ.motif(ctx,cx,y+h*0.52,s,fg,0.13);}
  if(border){ctx.fillStyle=border;ctx.fillRect(x,y,w,h*0.07);ctx.fillRect(x,y+h*0.93,w,h*0.07);}
  ctx.restore();
};
/* степной беркут (силуэт) в прямоугольнике w×h с центром cx,cy */
KZ.eagle=function(ctx,cx,cy,w,color){
  var k=w/200;ctx.save();ctx.translate(cx-100*k,cy-55*k);ctx.scale(k,k);ctx.fillStyle=color;ctx.beginPath();
  // левое крыло
  ctx.moveTo(94,50);ctx.bezierCurveTo(70,22,36,14,2,20);
  var pts=[[8,30],[14,27],[22,40],[30,35],[38,49],[48,43],[56,56],[66,50],[74,62],[86,58],[93,66]];
  pts.forEach(function(p){ctx.lineTo(p[0],p[1]);});
  ctx.lineTo(100,68);
  // правое крыло (зеркально)
  pts.slice().reverse().forEach(function(p){ctx.lineTo(200-p[0],p[1]);});
  ctx.lineTo(198,20);ctx.bezierCurveTo(164,14,130,22,106,50);ctx.closePath();ctx.fill();
  // тело, хвост, голова, клюв
  ctx.beginPath();ctx.ellipse(100,60,10,17,0,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.moveTo(91,72);ctx.lineTo(86,94);ctx.lineTo(95,90);ctx.lineTo(100,98);ctx.lineTo(105,90);ctx.lineTo(114,94);ctx.lineTo(109,72);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.arc(98,40,7.5,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.moveTo(92,37);ctx.lineTo(82,42);ctx.lineTo(92,45);ctx.closePath();ctx.fill();
  ctx.restore();
};
/* Государственный флаг РК: голубое полотнище, золотое солнце с 32 лучами, степной орёл, орнамент у древка */
KZ.flag=function(ctx,w,h){
  ctx.save();ctx.fillStyle=KZ.BLUE;ctx.fillRect(0,0,w,h);
  var g=KZ.GOLD;
  // орнамент у древка (вертикальная полоса)
  var ow=h*0.11,ox=h*0.06;var s=ow*0.95;
  for(var y=s*0.6;y<h;y+=s*1.02){ctx.save();ctx.translate(ox+ow/2,y);KZ.motif(ctx,0,-s*0.22,s*0.5,g,0.16);ctx.scale(1,-1);KZ.motif(ctx,0,-s*0.22,s*0.5,g,0.16);ctx.restore();}
  // солнце
  var cx=w*0.5,cy=h*0.4,r=h*0.15;ctx.fillStyle=g;
  ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
  for(var i=0;i<32;i++){var a=i*Math.PI*2/32,a1=a-Math.PI/64*0.75,a2=a+Math.PI/64*0.75,r1=r*1.16,r2=r*1.62;
    ctx.beginPath();ctx.moveTo(cx+Math.cos(a1)*r1,cy+Math.sin(a1)*r1);ctx.lineTo(cx+Math.cos(a)*r2,cy+Math.sin(a)*r2);ctx.lineTo(cx+Math.cos(a2)*r1,cy+Math.sin(a2)*r1);ctx.closePath();ctx.fill();}
  // орёл
  KZ.eagle(ctx,cx,h*0.72,h*0.62,g);
  ctx.restore();
};
KZ.flagCanvas=function(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;KZ.flag(c.getContext('2d'),w,h);return c;};
window.KZ=KZ;
})();
