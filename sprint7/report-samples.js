// Sample classes, checklist templates and rating scales for Progress reports.
// The Checklist templates and Rating scales screens show the same templates and scales.
window.ReportSamples=(()=>{
const g=(domain,section,...texts)=>texts.map(t=>[domain,section,t]);
const early=[...g('Literacy','Listening','Follows a one-step instruction','Responds to own name in a group'),...g('Literacy','Speaking','Uses two-word phrases','Names familiar objects'),...g('Numeracy','Counting','Counts up to five objects'),...g('Numeracy','Sorting','Matches objects by shape'),...g('Motor Skills','Gross motor','Climbs steps with support'),...g('Motor Skills','Fine motor','Stacks six blocks'),...g('Social-Emotional','Playing with others','Plays beside other children','Says goodbye calmly')];
const k1=[...g('Literacy','Speaking','Speaks in full sentences','Shares news with the class'),...g('Literacy','Reading','Identifies the first sound of a word','Recognises all upper-case letters'),...g('Literacy','Writing','Writes own first name'),...g('Numeracy','Counting','Counts and writes numbers to 20'),...g('Numeracy','Patterns','Creates an ABB pattern'),...g('Numeracy','Measurement','Compares length and height'),...g('Motor Skills','Gross motor','Hops five times on one foot'),...g('Motor Skills','Fine motor','Cuts along a curved line'),...g('Social-Emotional','Self and others','Solves a small conflict with words','Looks after own belongings')];
const k2=[...g('Literacy','Reading','Reads a short decodable story','Predicts what happens next in a story'),...g('Literacy','Writing','Writes a simple sentence','Uses a capital letter and full stop'),...g('Numeracy','Operations','Adds and subtracts within 10','Solves a one-step word problem'),...g('Numeracy','Shapes','Describes 2D and 3D shapes'),...g('Discovery of the World','Living things','Asks questions about living things','Records an observation'),...g('Motor Skills','Fine motor','Ties shoelaces'),...g('Social-Emotional','Self and others','Works in a team to finish a task','Explains own feelings')];
const zh=[...g('Listening and Speaking','Speaking','Greets others in Chinese','Answers a simple question in Chinese'),...g('Reading','Characters','Recognises ten common characters'),...g('Culture','Songs','Sings a Chinese song from memory')];
const ms=[...g('Listening and Speaking','Speaking','Greets others in Malay','Names family members in Malay'),...g('Reading','Words','Reads ten common Malay words'),...g('Culture','Stories','Retells a Malay folk story')];
const total=x=>x.length;
const make=(id,name,brand,level,language,goals,year=2026,effective='2026-01-06')=>({id,family:id,name,brand,level,language,year,version:1,status:'Published',goals,publication:{n:1,effective,total:total(goals),actor:'Priya Nair'},centreScope:{all:true,selected:[]}});
const templates=[
 make(101,'N1 Development Checklist','Small Wonder','N1','English',early),
 make(102,'K1 Development Checklist','Small Wonder','K1','English',k1),
 make(103,'K1 Chinese Language Checklist','Small Wonder','K1','Chinese',zh),
 make(104,'K2 Development Checklist','Small Wonder','K2','English',k2),
 make(105,'Agape N2 Checklist','Agape','N2','English',early),
 make(106,'Agape K1 Checklist','Agape','K1','English',k1),
 make(107,'Odyssey K1 Checklist','Odyssey','K1','English',k1),
 make(108,'Odyssey K2 Checklist','Odyssey','K2','English',k2),
 make(109,'K2 Chinese Language Checklist','Small Wonder','K2','Chinese',zh),
 make(110,'K1 Malay Language Checklist','Small Wonder','K1','Malay',ms),
 make(111,'Agape K1 Chinese Checklist','Agape','K1','Chinese',zh),
 make(112,'Odyssey K1 Chinese Checklist','Odyssey','K1','Chinese',zh)
];
// The next academic year can be prepared too. Added after the first samples.
const nextYear=[make(213,'N2 Development Checklist','Small Wonder','N2','English',early,2027,'2026-08-03'),make(214,'K1 Development Checklist','Small Wonder','K1','English',k1,2027,'2026-08-03')];
const level=(id,name,symbol='',repeat='1')=>({id,name,display:'',symbol,repeat,show:true});
const scales=[
 // A brand has one scale for all centres or one for each centre, never both (BBA-115 BR-003).
 {id:'sw-mountbatten',brand:'small-wonder',centre:'Mountbatten',name:'Mountbatten 4-point scale',levels:[level('sm-emerging','Emerging'),level('sm-developing','Developing'),level('sm-achieved','Achieved'),level('sm-exceeding','Exceeding')]},
 {id:'sw-bukit-timah',brand:'small-wonder',centre:'Bukit Timah',name:'Bukit Timah growth scale',levels:[level('sb-seed','Seed','🌱'),level('sb-sprout','Sprout','🌱','2'),level('sb-bloom','Bloom','🌱','3')]},
 {id:'odyssey-all',brand:'odyssey',centre:'',name:'Odyssey star scale',levels:[level('od-exploring','Exploring','★','1'),level('od-growing','Growing','★','2'),level('od-confident','Confident','★','3')]}
];
// Added once. A sample the user deletes later does not come back.
const once=(db,key,rows,later=[])=>{
 const had=db.reportSamples||0;if(had===3)return db;
 if(had<2)db[key]=db[key].filter(x=>x.id!=='sw-all');
 db[key].push(...structuredClone([...(had<2?rows:[]),...later]).filter(x=>!db[key].some(y=>y.id===x.id)));db.reportSamples=3;return db
};
// Every centre with sample classes has a release calendar. The periods before the current one are released.
const live=(label,day)=>({released:true,label,actor:'Priya Nair',date:day}),terms=(...ids)=>Object.fromEntries(ids.map((id,i)=>[id,live('Term '+(i+1),['2026-03-20','2026-06-05','2026-09-11'][i])]));
const months=Object.fromEntries(Array.from({length:11},(_,i)=>['month-2026-'+(i+1),live('Month '+(i+1)+' report','2026-'+String(i+2).padStart(2,'0')+'-05')]));
const calendars=[
 {brand:'small-wonder',centre:'Tampines',year:'2026',type:'Termly',periods:terms('t16','t17','t18')},{brand:'small-wonder',centre:'Mountbatten',year:'2026',type:'Termly',periods:terms('t16','t17','t18')},
 {brand:'small-wonder',centre:'Bukit Timah',year:'2026',type:'Termly',periods:terms('t16','t17','t18')},{brand:'agape',centre:'Agape Little Uni',year:'2026',type:'Termly',periods:terms('t3','t4','t5')},
 {brand:'odyssey',centre:'Orchard',year:'2026',type:'Monthly',periods:months}
];
// Adds the missing calendars once, and keeps every release the user has already set.
const addCalendars=db=>{
 if(db.reportSamples)return db;
 for(const c of structuredClone(calendars)){
  const own=db.calendars.find(x=>x.brand===c.brand&&x.centre===c.centre&&String(x.year)===c.year);
  if(!own){const id=db.nextId=Math.max(db.nextId||1,...db.calendars.map(x=>(x.id||0)+1));db.nextId++;db.calendars.push({id,...c})}
  else if(own.type===c.type&&!Object.keys(own.periods||{}).length)own.periods=c.periods
 }
 db.reportSamples=1;return db
};
const SW='Small Wonder',c=(id,name,level,brand,centre,leads,co,stage,children)=>({id,name,level,brand,brandId:brand.toLowerCase().replace(/ /g,'-'),centre,leads,co,stage,children});
// stage: how far the current period is, so the list shows every status.
const classes=[
 c('sunbeams','Sunbeams','N2',SW,'Tampines',['Priya Raman'],'Mei Lin','mixed',['Ethan Lim','Noah Tan','Chloe Tan','Mia Wong','Isla Ng','Lucas Koh','Zara Ahmad','Owen Teo','Layla Goh','Ezra Pinto']),
 c('daisies','Daisies','N2',SW,'Tampines',['Priya Raman'],'','started',['Aiden Koh','Sofia Lee','Ryan Lim','Hazel Chua','Kai Rahman','Nina Pillai','Toby Seah']),
 c('honeycombs','Honeycombs','K1',SW,'Tampines',['Chloe Ng','Daniel Koh'],'Mei Lin','mixed',['Sophia Chen','Rayyan Idris','Jayden Wee','Alya Hassan','Elijah Sim','Maya Nair','Ruby Foo','Aaron Yip']),
 c('blossoms','Blossoms','K2',SW,'Tampines',['Serene Ho'],'','sent',['Caleb Ho','Tricia Lam','Imran Yusof','Joy Neo','Dominic Tay','Farhan Malik','Gwen Lau']),
 c('acorns','Acorns','N1',SW,'Tampines',['Marissa Tay'],'','none',['Leo Fong','Ivy Chan','Adam Zain','Poppy Goh','Miles Ong']),
 c('willows','Willows','N2',SW,'Mountbatten',['Kelvin Toh'],'','started',['Emma Tan','Lucas Ng','Jasper Lee','Nur Aisyah','Holly Tan','Vihaan Rao']),
 c('maples','Maples','K1',SW,'Mountbatten',['Rachel Sim'],'Zhang Li','ready',['Amelia Chia','Bryce Lim','Dina Farid','Evan Poh','Freya Kaur','Gavin Soh']),
 c('frangipani','Frangipani','K1',SW,'Bukit Timah',['Elaine Foo'],'Zhang Li','mixed',['Hugo Tan','Irene Quek','Jonah Mah','Keisha Raj','Liam Wong','Megan Chew','Nathan Lau']),
 c('orchids','Orchids','K2',SW,'Bukit Timah',['Wei Ting Lau'],'','none',['Olivia Heng','Peter Yeo','Quinn Aziz','Rosie Tan','Sean Lim']),
 c('stars','Stars','N2','Agape','Agape Little Uni',['Grace Lau'],'','mixed',['Abigail Yong','Benedict Ang','Carissa Moh','Darren Chong','Esme Tan','Finn Lee']),
 c('rainbows','Rainbows','K1','Agape','Agape Little Uni',['Hannah Goh'],'','fresh',['Gemma Loh','Harris Omar','Inez Kwan','Joel Tham','Kira Menon','Lance Bay']),
 c('explorers','Explorers','K1','Odyssey','Orchard',['Jason Goh'],'','sent',['Mabel Low','Nico Santos','Orla Keane','Pierre Tan','Rhea Kapoor','Silas Koh']),
 c('voyagers','Voyagers','K2','Odyssey','Orchard',['Tara Menon'],'','none',['Tessa Yeo','Uri Lim','Vivian Cho','Wesley Ng','Yara Said'])
];
// Additional demo assignments let the lead test cross-centre setup without granting access to other teachers' classes.
for(const [id,name,brand,centre,child] of [
 ['mount','Foxes',SW,'Mountbatten','Luna Tay'],
 ['bukit','Poppies',SW,'Bukit Timah','Ruby Ho'],
 ['little','Fireflies','Agape','Agape Little Uni','Amy Koh'],
 ['orchard','Comets','Odyssey','Orchard','Ben Lim'],
])classes.push(c('demo-'+id,name,'K1',brand,centre,['Priya Raman'],'','fresh',[child]));
// Which class reports already exist, as [class, periods before the current one, created on].
// Odyssey releases every month, so its report of a term holds one report per child for each month.
const books=[['sunbeams',0,'2026-12-07'],['sunbeams',1,'2026-08-24'],['sunbeams',2,'2026-05-18'],['daisies',0,'2026-12-07'],['daisies',1,'2026-08-24'],['honeycombs',0,'2026-12-08'],['honeycombs',1,'2026-08-25'],['blossoms',0,'2026-12-04'],['blossoms',1,'2026-08-25'],['willows',0,'2026-12-09'],['maples',0,'2026-12-09'],['maples',1,'2026-08-26'],['frangipani',0,'2026-12-10'],['stars',0,'2026-12-08'],['stars',1,'2026-09-14'],['rainbows',0,'2026-12-14'],['explorers',0,'2026-09-07'],['explorers',1,'2026-06-05']];
return {templates,scales,calendars,classes,books,addCalendars,addTemplates:db=>once(db,'templates',templates,nextYear),addScales:db=>once(db,'scales',scales)}
})();
