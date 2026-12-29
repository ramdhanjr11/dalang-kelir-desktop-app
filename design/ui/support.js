document.write('<script src="https://unpkg.com/react@18/umd/react.development.js"><\/script><script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"><\/script><plaintext hidden>');
document.addEventListener('DOMContentLoaded',()=>{
// The page arrives as plain text, because the browser would move <sc-for> out of a table.
const raw=document.querySelector('plaintext'),text=raw.textContent.replace(/<(\/?)(table|thead|tbody|tr|th|td|select|option)(?=[\s>])/g,'<$1dc-$2');raw.remove();
const page=new DOMParser().parseFromString(text,'text/html');
const h=React.createElement,x=page.querySelector('x-dc'),hel=x.querySelector('helmet');
[...hel.children].forEach(e=>document.head.append(e));hel.remove();
const src=page.querySelector('[data-dc-script]').textContent;
class DCLogic extends React.Component{render(){return h(React.Fragment,null,...kids(x,this.renderVals()))}}
const get=(s,p)=>p.trim().split('.').reduce((o,k)=>o==null?o:o[k],Object.assign({true:true,false:false},s));
const val=(v,s)=>{const m=v.match(/^\s*\{\{([^}]*)\}\}\s*$/);return m?get(s,m[1]):v.replace(/\{\{([^}]*)\}\}/g,(_,p)=>{const r=get(s,p);return r==null?'':r})};
const ev={onmouseenter:'onMouseEnter',onmouseleave:'onMouseLeave',onfocus:'onFocus',onblur:'onBlur',onclick:'onClick',onchange:'onChange',onsubmit:'onSubmit',onkeydown:'onKeyDown',class:'className',for:'htmlFor',tabindex:'tabIndex'};
const css=t=>{const o={};t.split(/;(?![^(]*\))/).forEach(d=>{const i=d.indexOf(':');if(i>0)o[d.slice(0,i).trim().replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=d.slice(i+1).trim()});return o};
function kids(n,s){return [...n.childNodes].flatMap((c,i)=>node(c,s,i))}
function node(n,s,i){
if(n.nodeType===3){const t=n.textContent;return t.trim()?[t.replace(/\{\{([^}]*)\}\}/g,(_,p)=>{const r=get(s,p);return r==null?'':r})]:[]}
if(n.nodeType!==1)return[];
const g=n.localName.replace(/^dc-/,'');
if(g==='sc-if')return val(n.getAttribute('value'),s)?[h(React.Fragment,{key:i},...kids(n,s))]:[];
if(g==='sc-for')return (val(n.getAttribute('list'),s)||[]).map((it,k)=>h(React.Fragment,{key:i+'-'+k},...kids(n,{...s,[n.getAttribute('as')]:it,$index:k})));
const p={key:i};for(const a of n.attributes){const v=val(a.value,s);let k=ev[a.name]||a.name;if(k==='style')p.style=css(v);else{if(!/^(aria|data)-/.test(k))k=k.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());p[k]=v}}
return[h(g,p,...kids(n,s))]}
const C=new Function('DCLogic',src+';return Component')(DCLogic);
const r=document.createElement('div');document.body.append(r);ReactDOM.createRoot(r).render(h(C));
});
