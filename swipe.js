// Inline Lottie paths and spatial tangents also work when opened via file://.
const swipeHint = (() => {
  const fixed = k => ({a:0,k});
  const white = [1,1,1,1];
  function path(vertices,closed=false,incoming={},outgoing={}){
    const tangents = points => vertices.map((_,i)=>points[i] || [0,0]);
    return {ty:'sh',ks:fixed({v:vertices,i:tangents(incoming),o:tangents(outgoing),c:closed})};
  }
  function stroke(width){
    return {ty:'st',c:fixed(white),o:fixed(100),w:fixed(width),lc:2,lj:2};
  }
  function keys(values){
    return {a:1,k:values.map(([t,s,to,ti])=>({
      t,s,to,ti,i:{x:[.27],y:[1]},o:{x:[.38],y:[0]}
    }))};
  }
  function layer(ind,position,shapes,rotation=fixed(0)){
    return {ty:4,ind,ip:0,op:120,st:0,sr:1,shapes,
      ks:{a:fixed([0,0]),p:position,s:fixed([100,100]),r:rotation,o:fixed(100)}};
  }
  const hand=path([[-6,20],[-16,6],[-11,2],[-5,7],[-5,-15],[2,-15],[2,-4],[9,-2],[15,1],[20,6],[17,21]],
    true,{2:[-4,-4],5:[0,-5],7:[0,-4],8:[0,-4],9:[0,-4],10:[2,-4]},
    {1:[-3,-4],4:[0,-5],6:[1,-3],7:[2,-2],8:[3,-1],9:[0,7]});
  const motion=keys([
    [0,[54,46],[9,-18],[-16,-17]],
    [48,[121,46],[4,7],[4,1]],
    [60,[116,51],[-10,10],[12,10]],
    [108,[49,48],[-2,-5],[-3,3]],
    [120,[54,46]]
  ]);
  const tilt=keys([[0,[-13]],[44,[16]],[60,[9]],[105,[-18]],[120,[-13]]]);
  const arrows=[-1,1].map((sign,i)=>{
    const x=89+sign*52;
    const bend=path([[0,0],[sign*22,10]],false,{1:[-sign*6,-7]},{0:[sign*9,0]});
    const tip=path([[sign*12,11],[sign*22,10],[sign*21,0]]);
    return layer(i+2,fixed([x,28]),[bend,tip,stroke(2.7)]);
  });
  return lottie.loadAnimation({
    container:document.querySelector('.swipe-hint'),renderer:'svg',loop:true,autoplay:false,
    animationData:{v:'5.12.2',fr:48,ip:0,op:120,w:178,h:84,assets:[],layers:[
      layer(1,motion,[hand,{ty:'fl',c:fixed(white),o:fixed(100)},stroke(1.4)],tilt),
      ...arrows
    ]}
  });
})();
