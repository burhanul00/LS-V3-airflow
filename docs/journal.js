(()=>{
const by=id=>document.getElementById(id),body=document.body;
const keys={overview:'Overview',top:'Carousel',nests:'Labware nests',rear:'Behind scanner',ports:'Inlet'};
const hashes={overview:'simulation',top:'carousel',nests:'labware-nests',rear:'behind-scanner',ports:'inlet'};
const status=()=>{by('motion').textContent=by('play').textContent;by('viewname').textContent=model?'3D · 5 L/s assumed · '+keys[viewName]:'CFD section';body.classList.toggle('slice',!model);by('units').textContent=by('field').selectedIndex?'Mean air age · s':'Speed · m/s (log)'};
function show(full){body.classList.toggle('expanded',full);by('expand').textContent=full?'Journal':'Full controls';if(!full&&!model)changeMode(true);status()}
function useHash(){
const id=location.hash.slice(1),v=Object.keys(hashes).find(k=>hashes[k]===id);
if(v){show(true);if(!model)changeMode(true);go(v);status();by('simulation').scrollIntoView()}
else if(id){show(false);by(id)?.scrollIntoView()}
}
by('expand').onclick=()=>{if(body.classList.contains('expanded')){history.replaceState(null,'','#summary');show(false);by('summary').scrollIntoView()}else{show(true);history.replaceState(null,'','#'+hashes[viewName]);by('simulation').scrollIntoView()}};
by('motion').onclick=()=>by('play').click();
by('simulation').addEventListener('click',e=>{status();if(e.target.dataset.view||e.target.id==='home')history.replaceState(null,'','#'+hashes[viewName])});
by('field').addEventListener('change',status);
by('share').onclick=async()=>{let url=location.href;try{await navigator.clipboard.writeText(url);by('share').querySelector('span').textContent='Copied';setTimeout(()=>by('share').querySelector('span').textContent='Copy link',1800)}catch{prompt('Copy this link',url)}};
document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',e=>{e.preventDefault();history.pushState(null,'',link.getAttribute('href'));useHash()}));
addEventListener('hashchange',useHash);addEventListener('popstate',()=>{if(!location.hash)show(false)});
status();useHash();
})();
