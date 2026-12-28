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
const t4=term('t19','Term 4','2026','2026-09-14','2026-12-18'),next=term('t26','Term 1','2027','2027-01-04','2027-03-12'),nextB={...next,id:'t31'},sem=term('t14','Semester 2','2026','2026-06-29','2026-12-31'),ag=term('t6','Term 4','2026','2026-10-01','2026-12-31'),od=term('t11','Term 4','2026','2026-09-02','2026-12-31'),br={...t4,id:'t24'};
const c=(id,name,centre,level,trainer,classroom,days,time,fee,model,period,startDate,count,places,capacity,description,extra={})=>({id,name,centre,level,trainer,classroom,days,time,fee,model,term:period,startDate,count,places,capacity,description,...extra});
const ALL='All levels';
const classes=[
 c('T1','Swimming · Dolphins',T,'K1','Colin Tan','Partner pool',[2,4],'14:15–15:15','Swimming Enrichment','Per session',t4,'2026-09-15',30,7,8,'Water confidence and stroke basics at the partner pool.'),
 c('T2','Ballet · Beginners',T,'K2','Daphne Soh','Studio 1',[1],'15:30–16:15','Ballet monthly','Per month',t4,'2026-09-14',15,6,10,'Posture, rhythm and first positions.'),
 c('T3','Music & Movement · Nursery',T,'Nursery','Rachel Lee','Music room',[5],'09:30–10:15','Music & movement','Per session',t4,'2026-09-18',14,6,10,'Songs, instruments and dance.'),
 c('T4','Chess Club',T,'K2','Daniel Wong','Studio 2',[3],'16:00–17:00','Monthly club','Per month',t4,'2026-09-16',16,7,12,'Openings, puzzles and friendly games.'),
 c('T5','Phonics Fun',T,ALL,'Priya Menon','Language room',[1,3,5],'11:00–11:45','New tariff','Per session',t4,'2026-09-14',44,10,12,'Letter sounds and early reading in small groups.'),
 c('T6','Swimming · Starfish',T,'Nursery','Colin Tan','Partner pool',[1,3],'14:45–15:30','Swimming Enrichment','Per session',next,'2027-01-04',20,5,5,'First swimming class for young children.'),
 c('T7','Speech & Drama · Juniors',T,'K1','Mr Daniel Ho','Drama studio',[2],'14:00–15:00','Drama term','Per term',next,'2027-01-05',10,4,10,'Confidence, projection and storytelling.'),
 c('T8','Junior Science Lab',T,'K2','Daniel Wong','Science corner',[4],'15:30–16:30','Junior science','Per session',next,'2027-01-07',10,3,12,'Simple experiments with everyday materials.'),
 c('B1','Ballet · Twirls',B,'Nursery','Daphne Soh','Dance studio',[2],'10:00–10:45','Ballet monthly','Per month',t4,'2026-09-15',16,5,8,'Creative ballet for beginners.'),
 c('B2','Little Chefs',B,'K1','Rachel Lee','Kitchen',[4],'10:00–11:00','Creative arts','Per session',t4,'2026-09-17',14,5,8,'Simple recipes and kitchen safety.',{closed:'2026-11-26'}),
 c('B3','Mandarin Explorers · C',B,'K2','Mei Ling Chua','Language corner',[2,5],'16:15–17:15','Mandarin tuition','Per session',nextB,'2027-01-05',18,4,10,'Spoken Mandarin through songs and play.'),
 c('K1','Swimming · KL',K,ALL,'Amy Lim','Partner pool',[2],'14:30–15:30','Swimming Enrichment','Per session',sem,'2026-07-07',26,8,10,'Water safety and basic strokes.'),
 c('K2','Art Studio · KL',K,'K2','Nurul Huda','Art room',[3,5],'10:30–11:30','Monthly club','Per month',sem,'2026-07-01',52,6,6,'Batik, clay and collage.'),
 c('N1','Phonics Fun · Mountbatten',M,'Pre-Nursery','Priya Menon','Room 2',[2,4],'09:30–10:15','Phonics','Per session',t4,'2026-09-15',30,5,8,'Letter sounds through stories.'),
 c('N2','Coding Club',M,'K2','Daniel Wong','IT room',[5],'15:00–16:00','Monthly club','Per month',t4,'2026-09-18',14,5,10,'Block coding and simple robots.'),
 c('G1','Phonics Stars',A,'K1','Grace Lau','Room A',[1,3],'10:00–10:45','Phonics','Per session',ag,'2026-10-05',24,5,10,'Reading and spelling games.'),
 c('G2','Coding Explorers',A,'K2','Jason Goh','Media room',[5],'14:00–15:00','Coding club','Per month',ag,'2026-10-02',13,4,8,'Logic, patterns and first programs.'),
 c('O1','Gymnastics',O,ALL,'Jason Goh','Gym hall',[4],'15:00–16:00','Creative arts','Per session',od,'2026-09-03',17,8,10,'Balance, strength and coordination.'),
 c('O2','Phonics · Orchard',O,'K1','Grace Lau','Library',[2,3],'09:00–09:45','Phonics','Per session',od,'2026-09-08',32,4,8,'Letter sounds and rhymes.'),
 c('H1','Montessori Music',H,ALL,'Grace Lau','Music corner',[1],'11:00–11:45','Creative arts','Per session',br,'2026-09-14',15,6,10,'Rhythm, bells and singing.')
];
// Children with an earlier record who also join another class.
// How many of the children above join each of the first six classes.
const more={M1:5,M2:6,S1:5,R1:6,M3:4,A1:5};
const extra={T6:['Chloe Ng'],T7:['Emma Tan','Liam Ng','Grace Ho'],B3:['Ryan Ong','Rafael Tan']};
return {kids,left,pauses,leaves,allergy,classes,extra,more}
})();
