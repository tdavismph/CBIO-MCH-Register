/* Keep the reader's place when the page is redrawn after an answer is touched.
   On iPad and iPhone the page could jump back to the top: while the old screen is being replaced the page is briefly shorter,
   the browser moves the view up, and that late move can win over the Register's own scrollTo. Two guards:
   (1) hold the page's height while it is redrawn; (2) after the redraw, put the view back where the Register last asked for it. */
(function(){
  if(typeof render!=="function")return;
  const st=window.scrollTo.bind(window);let want=null,tick=0;
  window.scrollTo=function(a,b){want=(a&&typeof a==="object")?(a.top==null?null:a.top):b;return st.apply(null,arguments);};
  const r0=render;
  render=function(){
    const app=document.getElementById("app"),h=app?app.offsetHeight:0,id=++tick;
    if(app&&h)app.style.minHeight=h+"px";
    want=null;
    try{return r0.apply(this,arguments);}
    finally{requestAnimationFrame(()=>{
      if(id!==tick)return;
      if(app)app.style.minHeight="";
      const w=want;if(w==null)return;
      const fix=()=>{if(id===tick&&Math.abs(window.scrollY-w)>2)st(0,w);};
      fix();requestAnimationFrame(fix);
      setTimeout(()=>{if(id===tick&&w>2&&window.scrollY<=2)st(0,w);},120);
    });}
  };
})();
