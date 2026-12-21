// Shared theme controller for the injected Shadow DOM and the SDK side panel.
module.exports = function createAgPulseTheme() {
  const palettes = {
    dark: { scheme:'dark', page:'#121315', background:'#1c1d1f', card:'#2a2c2f', 'card-end':'#303235', foreground:'#e1e3e7', chip:'#aaaeb6', muted:'#adb2ba', subtle:'#a3aab5', label:'#b8bdc5', hover:'#292b2e', 'hover-text':'#d9dce2', accent:'#85a8ff', emphasis:'#dbe5ff', border:'#41454d', separator:'#ffffff15', track:'#ffffff15', control:'#383b3f', 'control-text':'#c2c7d1', menu:'#303338', selected:'#444950', ring:'#9fadc7', 'ring-track':'#565c67', dot:'#777c84', success:'#8bb19b', warning:'#d7b079', danger:'#e99b9b', shadow:'#0005' },
    light: { scheme:'light', page:'#f5f6f8', background:'#ffffff', card:'#ffffff', 'card-end':'#f5f7fa', foreground:'#202631', chip:'#485261', muted:'#596575', subtle:'#626d7c', label:'#515c6b', hover:'#e9edf3', 'hover-text':'#172333', accent:'#315fc4', emphasis:'#284e9b', border:'#ccd3df', separator:'#18253b20', track:'#dce2ec', control:'#e8edf4', 'control-text':'#354255', menu:'#ffffff', selected:'#e4ebf6', ring:'#4667a0', 'ring-track':'#c5cedd', dot:'#707b8a', success:'#347451', warning:'#8b601b', danger:'#b13c3c', shadow:'#14234026' },
  };
  const declarations = theme => Object.entries(palettes[theme]).map(([key,value])=>`--pulse-${key}:${value}`).join(';');
  function css(selector) {
    return `${selector}{${declarations('dark')}}${selector}[data-pulse-theme="light"]{${declarations('light')}}@media(prefers-color-scheme:light){${selector}:not([data-pulse-theme]){${declarations('light')}}}`;
  }
  // Shadow selectors need the attribute inside :host(), unlike ordinary DOM.
  function shadowCss() {
    return `:host{${declarations('dark')}}:host([data-pulse-theme="light"]){${declarations('light')}}`;
  }
  function normalizeHostTheme(value) {
    const result={};
    if(!value||typeof value!=='object'||Array.isArray(value))return result;
    if(['dark','light','system'].includes(value.mode))result.mode=value.mode;
    for(const mode of ['dark','light']){
      for(const key of ['primary','background','foregroundOverride']){
        const color=value[mode]?.[key];
        if(typeof color!=='string'||!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color))continue;
        (result[mode]||={})[key]=(color.length===4?'#'+Array.from(color.slice(1),v=>v+v).join(''):color).toLowerCase();
      }
    }
    return result;
  }
  const luminance=rgb=>rgb.map(value=>{value/=255;return value<=.04045?value/12.92:((value+.055)/1.055)**2.4;}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
  const mix=(a,b,amount)=>a.map((value,i)=>Math.round(value+(b[i]-value)*amount));
  const colorCss=color=>'rgb('+color.join(' ')+')';
  function attach(target, { embedded = false } = {}) {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const canvas = document.createElement('canvas'); canvas.width=canvas.height=1;
    const context = canvas.getContext('2d', { willReadFrequently:true });
    let stopped=false,hostTheme={};
    function rgb(color) {
      if (!color || !context || !CSS.supports('color',color)) return null;
      context.clearRect(0,0,1,1); context.fillStyle='transparent';context.fillStyle=color; context.fillRect(0,0,1,1);
      const [r,g,b,a]=context.getImageData(0,0,1,1).data;
      if (a<250) return null; // Transparent surfaces do not define a theme.
      return [r,g,b];
    }
    function fromColor(color) {
      const values=rgb(color);return values ? .2126*values[0]+.7152*values[1]+.0722*values[2]>=145?'light':'dark' : null;
    }
    function explicit(element) {
      if (!element) return null;
      for (const key of ['data-theme','data-color-mode','data-theme-mode','data-vscode-theme-kind']) {
        const value=element.getAttribute(key)?.toLowerCase();
        if (/^(light|light-theme|vs|vscode-light|hc-light)$/.test(value)) return 'light';
        if (/^(dark|dark-theme|vs-dark|vscode-dark|hc-black|hc-dark)$/.test(value)) return 'dark';
      }
      const classes=element.classList;
      const light=['light','light-theme','theme-light','vscode-light','vs'].some(value=>classes.contains(value));
      const dark=['dark','dark-theme','theme-dark','vscode-dark','vs-dark','hc-black'].some(value=>classes.contains(value));
      return light===dark ? null : light ? 'light' : 'dark';
    }
    function resolve() {
      const root=document.documentElement;
      // App settings override the OS, including when the app uses a fixed theme.
      const declared=explicit(document.body)||explicit(root);
      if (declared) return declared;
      // The sidecar SDK pushes --background on theme-change messages.
      const sdk=fromColor(getComputedStyle(root).getPropertyValue('--background').trim());
      if (sdk) return sdk;
      if (embedded) {
        for (let element=target.parentElement;element;element=element.parentElement) {
          const theme=explicit(element)||fromColor(getComputedStyle(element).backgroundColor);
          if (theme) return theme;
        }
        const scheme=getComputedStyle(root).colorScheme;
        if (scheme==='light'||scheme==='dark') return scheme;
      }
      if(hostTheme.mode==='light'||hostTheme.mode==='dark')return hostTheme.mode;
      return media.matches ? 'dark' : 'light';
    }
    function hostColor(tokens) {
      // The renderer's active primary wins over saved seeds: a user may have
      // switched back to a preset while retaining custom-theme settings.
      const elements=embedded?[target.parentElement,document.body,document.documentElement]:[document.documentElement,document.body];
      for(const element of elements.filter(Boolean)){
        const style=getComputedStyle(element);
        for(const token of tokens){
          const value=style.getPropertyValue(token).trim();
          if(!value)continue;
          const color=rgb(value)||rgb(`hsl(${value})`);
          if(color)return color;
        }
      }
      return null;
    }
    function readableColor(color,surfaces) {
      const readable=values=>surfaces.every(surface=>contrast(values,surface)>=4.5);
      if(readable(color))return colorCss(color);
      // Keep the selected hue while ensuring small accent text stays legible.
      const ends=[[255,255,255],[0,0,0]];
      const score=values=>Math.min(...surfaces.map(surface=>contrast(values,surface)));
      const end=score(ends[0])>=score(ends[1])?ends[0]:ends[1];
      for(let step=1;step<=100;step++){
        const mixed=mix(color,end,step/100);
        if(readable(mixed))return colorCss(mixed);
      }
      return colorCss(end);
    }
    function surfaceColors(theme) {
      let background=hostColor(['--background','--color-background'])||rgb(hostTheme[theme]?.background);
      if(!background&&embedded){
        for(let element=target.parentElement;element;element=element.parentElement){
          background=rgb(getComputedStyle(element).backgroundColor);if(background)break;
        }
      }
      if(!background)return {};
      // Use actual host card surfaces (including color-mix/OKLCH) where available.
      // If only a seed exists, derive a subtle raised surface in the same hue.
      const dark=luminance(background)<.35,end=dark?[255,255,255]:[0,0,0];
      let card=hostColor(['--popover','--card','--color-card'])||mix(background,end,dark?.05:.015);
      // Wildly incompatible host tokens must not make shared text unreadable.
      const commonContrast=bg=>Math.max(...[[255,255,255],[0,0,0]].map(fg=>Math.min(contrast(fg,background),contrast(fg,bg))));
      if(commonContrast(card)<4.5)card=mix(background,end,dark?.05:.015);
      const doc=target?.ownerDocument,rootEl=doc?.documentElement,bodyEl=doc?.body;
      const rootStyle=typeof getComputedStyle==='function'&&rootEl?getComputedStyle(rootEl):null;
      const bodyStyle=typeof getComputedStyle==='function'&&bodyEl?getComputedStyle(bodyEl):null;
      const parseRgba=(color,backdrop)=>{
        const raw=String(color||'').trim(),base=backdrop||[255,255,255];
        const hex=raw.match(/^#([0-9a-f]{4}|[0-9a-f]{8})$/i);
        if(hex){
          const h=hex[1].length===4?Array.from(hex[1],c=>c+c).join(''):hex[1];
          const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16),a=parseInt(h.slice(6,8),16)/255;
          if(a<=0)return null;
          return [Math.round(base[0]*(1-a)+r*a),Math.round(base[1]*(1-a)+g*a),Math.round(base[2]*(1-a)+b*a)];
        }
        const m=raw.match(/^rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/i);
        if(!m)return null;
        const r=Number(m[1]),g=Number(m[2]),b=Number(m[3]),a=m[4]===undefined?1:m[4].endsWith('%')?Number(m[4].slice(0,-1))/100:Number(m[4]);
        if(!Number.isFinite(r)||!Number.isFinite(g)||!Number.isFinite(b)||!Number.isFinite(a)||a<=0)return null;
        return [Math.round(base[0]*(1-a)+r*a),Math.round(base[1]*(1-a)+g*a),Math.round(base[2]*(1-a)+b*a)];
      };
      const hostVar=(names,backdrop)=>{
        for(const s of [bodyStyle,rootStyle]){
          if(!s)continue;
          for(const n of names){
            const raw=s.getPropertyValue(n)?.trim();if(!raw)continue;
            const c=parseRgba(raw,backdrop)||rgb(raw);if(c)return c;
          }
        }
        return null;
      };
      const hover=hostVar(['--secondary','--muted'],card)||mix(card,end,dark?.07:.045),control=mix(card,end,dark?.08:.06),selected=mix(card,end,.12);
      const surfaces=[background,card,hover,control,selected];
      const foreground=hostColor(['--foreground','--color-foreground'])||rgb(hostTheme[theme]?.foregroundOverride)||rgb(palettes[dark?'dark':'light'].foreground);
      const text=rgb(readableColor(foreground,surfaces));
      const hostMuted=hostVar(['--muted-foreground'],card),hostLabel=hostVar(['--secondary-foreground'],card);
      const hostBorder=hostVar(['--card-border','--border'],card),hostSep=hostVar(['--border','--card-border'],card);
      const hostTrack=hostVar(['--secondary','--muted'],card);
      const values={page:background,background,card,'card-end':card,menu:card,hover,control,selected,
        foreground:text,chip:hostLabel||mix(card,text,.82),muted:hostMuted||mix(card,text,.62),subtle:hostMuted||mix(card,text,.58),label:hostLabel||mix(card,text,.82),
        'hover-text':text,'control-text':hostLabel||mix(card,text,.85),border:hostBorder||mix(card,text,dark?.14:.1),separator:hostSep||mix(card,text,dark?.1:.07),track:hostTrack||mix(card,text,dark?.14:.08),
        'ring-track':hostTrack||mix(card,text,dark?.2:.12),dot:hostMuted||mix(card,text,.6)};
      for(const key of ['chip','muted','subtle','label','control-text'])values[key]=rgb(readableColor(values[key],surfaces));
      return Object.fromEntries(Object.entries(values).map(([key,value])=>[key,colorCss(value)]));
    }
    function update() {
      if (stopped) return;
      const theme=resolve();
      if (target.dataset.pulseTheme!==theme) target.dataset.pulseTheme=theme;
      const values=surfaceColors(theme);
      const surfaces=[values.card||palettes[theme].card,values.background||palettes[theme].background,values.control||palettes[theme].control].map(rgb);
      const primary=hostColor(['--primary','--color-primary'])||rgb(hostTheme[theme]?.primary);
      if(primary){values.accent=colorCss(primary);values.ring=colorCss(primary);}
      if(primary||values.card)values.emphasis=readableColor(primary||rgb(palettes[theme].emphasis),surfaces);
      // Severity text follows custom theme tokens when present while staying readable.
      if(values.card){
        const statusTokens={success:['--success'],warning:['--warning'],danger:['--error','--destructive']};
        for(const key of ['success','warning','danger']){
          const seed=hostColor(statusTokens[key])||rgb(palettes[theme][key]);
          values[key]=readableColor(seed,surfaces);
        }
      }
      for(const key of Object.keys(palettes[theme])){
        const property='--pulse-'+key,value=values[key];
        if(value){if(target.style.getPropertyValue(property)!==value)target.style.setProperty(property,value);}
        else if(target.style.getPropertyValue(property))target.style.removeProperty(property);
      }
      const doc=target?.ownerDocument,rootStyle=typeof getComputedStyle==='function'&&doc?.documentElement?getComputedStyle(doc.documentElement):null;
      const bodyStyle=typeof getComputedStyle==='function'&&doc?.body?getComputedStyle(doc.body):null;
      const cleanFont=v=>{const s=String(v||'').trim();return s&&s!=='inherit'&&s!=='initial'?s:'';};
      const hostFont=(target!==doc?.documentElement?cleanFont(bodyStyle?.fontFamily):'')||cleanFont(rootStyle?.getPropertyValue('--font-sans'))||'"Google Sans Flex", "Google Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
      const hostMono=cleanFont(rootStyle?.getPropertyValue('--editor-font-family'))||cleanFont(rootStyle?.getPropertyValue('--font-mono'))||'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      if(target.style.getPropertyValue('--pulse-font')!==hostFont)target.style.setProperty('--pulse-font',hostFont);
      if(target.style.getPropertyValue('--pulse-mono')!==hostMono)target.style.setProperty('--pulse-mono',hostMono);
      const primaryColor=hostColor(['--primary'])||rgb(hostTheme[theme]?.primary);
      const accentCss=primaryColor?colorCss(primaryColor):(theme==='dark'?'#3b82f6':'#2f75c3');
      if(target.style.getPropertyValue('--pulse-accent')!==accentCss)target.style.setProperty('--pulse-accent',accentCss);
      const valueCss=values.label||values.foreground||(theme==='dark'?'#d4d4d8':'#3f3f46');
      if(target.style.getPropertyValue('--pulse-value')!==valueCss)target.style.setProperty('--pulse-value',valueCss);
      const cardShadowCss=theme==='dark'?'0 10px 30px rgba(0,0,0,0.45), 0 2px 8px rgba(0,0,0,0.28)':'0 8px 28px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.04)';
      if(target.style.getPropertyValue('--pulse-card-shadow')!==cardShadowCss)target.style.setProperty('--pulse-card-shadow',cardShadowCss);
      return theme;
    }
    const observer=new MutationObserver(update);
    const attributes=['class','style','data-theme','data-color-mode','data-theme-mode','data-vscode-theme-kind','data-agy-font','data-agy-theme','data-newux-theme'];
    const elements=new Set([document.documentElement,document.body]);
    if (embedded) for(let element=target.parentElement;element;element=element.parentElement) elements.add(element);
    for(const element of elements) if(element) observer.observe(element,{attributes:true,attributeFilter:attributes});
    if(document.head) observer.observe(document.head,{childList:true,subtree:true,attributes:true,attributeFilter:['href','media','disabled']});
    media.addEventListener('change',update);
    // Catch stylesheet replacement and reparented composers without observing chat text.
    const timer=setInterval(update,1500);
    update();
    return { update, setHostTheme(value) { hostTheme=normalizeHostTheme(value);return update(); }, dispose() { stopped=true;observer.disconnect();media.removeEventListener('change',update);clearInterval(timer); } };
  }
  return { css, shadowCss, attach, normalizeHostTheme };
};
