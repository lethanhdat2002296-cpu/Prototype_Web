// Sample children and classes for Enrichment. enrichment-data.js turns them into enrolments, attendance and history.
window.EnrichmentSamples=(()=>{
const T='Small Wonder Tampines',B='Small Wonder Bukit Timah',K='Small Wonder Kuala Lumpur',M='Small Wonder Mountbatten',A='Agape Little Uni',O='Odyssey Orchard',H='Brighton Campus';
const kids={
 [T]:{Nursery:['Aria Goh','Benjamin Low','Clara Yeo','Danish Iskandar','Evelyn Chia','Farah Nabila'],K1:['Gabriel Sim','Hannah Teo','Irfan Hakim','Jasmine Kaur','Kayden Ang','Lily Chew','Marcus Tay','Nadia Rahim'],K2:['Oscar Pang','Phoebe Lau','Qistina Azman','Reuben Nair','Sienna Foo','Tristan Quek','Umar Farouk','Vera Chong']},
 [B]:{Nursery:['Winston Heng','Xin Yi Lee','Yasmin Aziz','Zachary Poh','Alicia Seah'],K1:['Bryan Kwok','Charlotte Lum','Dylan Raj','Elena Wee','Felix Toh'],K2:['Georgia Ho','Harith Osman','Isabelle Khoo','Jayden Mak']},
 [K]:{K1:['Aisyah Karim','Brandon Lai','Chen Wei Jie','Darshini Pillai','Edwin Moh'],K2:['Faris Zulkifli','Gwen Yap','Haziq Amir','Ivy Kong','Jia Hui Tan','Kavin Raj']},
 [M]:{'Pre-Nursery':['Luna Ong','Micah Tan','Nora Salleh','Owen Lim','Penny Chua'],K2:['Quentin Soh','Rania Yusof','Samuel Goh','Tessa Lee','Uma Devi']},
 [A]:{K1:['Adele Chan','Boaz Lim','Caleb Ng','Deborah Koh','Esther Tan'],K2:['Gideon Wong','Hope Lee','Isaac Teo','Joanna Sim']},
 [O]:{K1:['Kaira Singh','Leon Chua','Mila Fernandez','Noel Tan'],K2:['Olive Yong','Pranav Iyer','Rachel Koh','Seth Low','Tara Menon']},
 [H]:{Nursery:['Ulric Neo','Violet Tham','Wei Xuan Lim'],K1:['Xavier Boon','Ysabel Cruz','Zane Malik']}
};
// Last day at the centre, temporary withdrawal, approved leave and allergy of the children who have one.
const left={'Marcus Tay':'2026-11-20','Dylan Raj':'2026-12-04','Vera Chong':'2027-02-12','Ivy Kong':'2026-10-30','Penny Chua':'2027-01-29'};
const pauses={'Hannah Teo':[['2026-12-07','2027-01-03']],'Sienna Foo':[['2026-11-23','2026-12-31']],'Winston Heng':[['2026-12-14','2026-12-31']],'Gwen Yap':[['2026-10-05','2026-10-30'],['2026-12-21','2026-12-31']],'Tessa Lee':[['2026-12-01','2026-12-31']],'Caleb Ng':[['2026-11-02','2026-11-27']],'Seth Low':[['2026-12-16','2027-01-10']]};
const leaves={'Emma Tan':[['2026-10-12','2026-10-14']],'Ethan Tan':[['2026-12-16','2026-12-16']],'Grace Ho':[['2026-12-23','2026-12-23']],'Hana Koh':[['2026-11-17','2026-11-20']],'Adam Rahman':[['2026-12-21','2026-12-24']],
 'Gabriel Sim':[['2026-12-22','2026-12-24'],['2026-10-06','2026-10-08']],'Irfan Hakim':[['2026-11-24','2026-11-26']],'Oscar Pang':[['2026-12-23','2026-12-23']],'Qistina Azman':[['2026-12-21','2026-12-23']],'Aria Goh':[['2026-12-23','2026-12-28']],
 'Charlotte Lum':[['2026-12-08','2026-12-10']],'Yasmin Aziz':[['2026-12-15','2026-12-15']],'Haziq Amir':[['2026-12-22','2026-12-23']],'Aisyah Karim':[['2026-11-10','2026-11-13']],'Samuel Goh':[['2026-12-11','2026-12-11']],'Boaz Lim':[['2026-12-21','2026-12-23']],'Pranav Iyer':[['2026-12-17','2026-12-17']],'Violet Tham':[['2026-11-24','2026-11-24']]};
const allergy={'Clara Yeo':'Peanut allergy','Kayden Ang':'Egg allergy','Reuben Nair':'Seafood allergy','Xin Yi Lee':'Peanut allergy','Haziq Amir':'Seafood allergy','Owen Lim':'Egg allergy','Hope Lee':'Milk allergy','Kaira Singh':'Peanut allergy'};
// The terms of these centres in Academic year & terms.
const term=(id,name,year,from,to)=>({id,name,year,from,to});
const t4=term('t19','Term 4','2026','2026-09-14','2026-12-18'),next=term('t26','Term 1','2027','2027-01-04','2027-03-12'),sem=term('t14','Semester 2','2026','2026-06-29','2026-12-31'),ag=term('t6','Term 4','2026','2026-10-01','2026-12-31');
const c=(id,name,centre,level,trainer,classroom,days,time,fee,model,period,startDate,count,places,capacity,description,extra={})=>({id,name,centre,level,trainer,classroom,days,time,fee,model,term:period,startDate,count,places,capacity,description,...extra});
const ALL='All levels';
// Together with the six classes of enrichment-data.js: running, closed and not started, with every fee type.
const classes=[
 c('T4','Chess Club',T,'K2','Daniel Wong','Studio 2',[3],'16:00–17:00','Monthly club','Per month',t4,'2026-09-16',16,5,12,'Openings, puzzles and friendly games.'),
 c('T7','Speech & Drama · Juniors',T,'K1','Mr Daniel Ho','Drama studio',[2],'14:00–15:00','Drama term','Per term',next,'2027-01-05',10,4,4,'Confidence, projection and storytelling.'),
 c('K2','Art Studio · KL',K,'K2','Nurul Huda','Art room',[3,5],'10:30–11:30','Monthly club','Per month',sem,'2026-07-01',52,5,6,'Batik, clay and collage.'),
 c('G1','Phonics Stars',A,'K1','Grace Lau','Room A',[1,3],'10:00–10:45','Phonics','Per session',ag,'2026-10-05',24,5,10,'Reading and spelling games.')
];
// How many of the children above also join each of the first six classes.
const more={M1:2,M2:4,S1:3,R1:4,M3:3,A1:3};
// Children with an earlier record who also join another class.
const extra={T7:['Emma Tan','Liam Ng','Grace Ho']};
return {kids,left,pauses,leaves,allergy,classes,extra,more,terms:{t4,sem}}
})();
