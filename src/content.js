// The Host's lines, achievements and item names. All original.
export const HOST={
  floorStart:["Welcome back, viewers! Fresh meat on Floor One. Let's see how long this one lasts. I've got the under at four minutes.","Contestant, the stairwell is somewhere on this floor and it seals when that clock hits zero. Nobody told you? I'm telling you now. Very fair.","Floor Two! Same smell, worse residents. Our legal team says you signed for this."],
  firstKill:["First blood! The audience gasped. One of them fainted. We're counting that as engagement.","Look at that, a kill. Our sponsors just exhaled for the first time this season."],
  kill:["Another one tidied up. The cleaning crew sends its regards.","That's going in the montage. Probably the blooper part, but still.","Efficient. Unsettling. Very marketable."],
  combo:["A three-hit chain! Somebody's been reading the manual. We don't have a manual. Impressive.","Combo! The chat is typing in all capitals."],
  lowHealth:["Your health is looking a little... honest. Maybe drink something red. Not the floor puddles.","Medical says you're 'technically fine.' Medical also says they'd like to leave early.","Oh, you're bleeding. The ratings love it when you bleed. Please do it near a camera."],
  levelUp:["Level up! You're now slightly less disposable. Spend those points before you forget how numbers work.","Ding! That's the sound of personal growth. Also the sound of the microwave in the booth."],
  crate:["A loot crate! Remember kids, gambling is bad, unless it's televised.","Ooh, unboxing content. Hold it up to the drone. No, the other drone."],
  sponsor:["The audience is FERAL! A sponsor just dropped you a gift. They'd like you to say their name. You don't know their name. Neither do I.","Sponsor crate inbound! Courtesy of Hollowell & Sons Discount Coffins: 'You'll need us eventually.'"],
  nearStairs:["You can smell the stairwell from here. That's either fresh air or something died in it. Usually both.","Stairwell ahead! Mind the large gentleman. He hasn't had a visitor in weeks and he's VERY lonely."],
  idle:["Hello? Contestant? We're paying for this airtime. Do literally anything.","Our viewers are now watching a man stand still. Thrilling. Truly. I'm going to get a coffee.","Standing still is a bold creative choice. The algorithm hates it."],
  bossIntro:["Ladies, gentlemen and things in jars: THE WARDEN. Last season's contestant, this season's furniture. Fight!","He skipped the terms of service and now he IS the terms of service. Good luck!"],
  bossPhase:["Oh, he's angry now. You've made him angry. That's on you.","Half health! The Warden would like to remind you he has nothing left to lose. Literally. We took it."],
  bossDead:["THE WARDEN IS DOWN! Ratings are through the roof. The roof is concerned. Stairwell's open, champ.","Unbelievable! Somebody check if he's under contract for next season."],
  timer:["Two minutes left on the clock. The stairwell is warming up its little lock. Hurry.","Tick, tock. I'm legally required to say tick, tock."],
  death:["And they're down! Don't worry, folks, we have plenty more where that came from. Like, a warehouse.","That was a lot of effort for a very short episode. Thanks for playing, I guess.","We'll be naming a hallway after you. A small one. With a puddle.","The audience would like a refund. The audience is not getting a refund."],
  sealed:["The stairwell sealed. You're décor now. Tasteful, though.","Time's up! Floor's closed. Please remain where you are forever."],
  stairsSealed:["The stairwell is sealed while the Warden breathes. Well, 'breathes.' Do something about that."],
  floor2Done:["You made it to the bottom of Floor Two! That's where our budget ran out. Stay tuned for Floor Three."],
  dodge:["Rolled right through it! The insurance adjuster is weeping with joy."],
};
export const ACH={
  firstKill:{name:'Introductory Violence',desc:'You hurt something on purpose. Character development!',rew:'Bronze Crate'},
  combo:{name:'Three Is A Crowd',desc:'Landed a full three-hit chain. Your arm is very proud of itself.',rew:'Audience +2'},
  dodge:{name:'Rolling Disclaimer',desc:'Dodged through an attack. Your knees filed a formal complaint.',rew:'Audience +2'},
  bomb2:{name:'Collateral Enthusiast',desc:'Two kills with one bomb. Environmentally irresponsible. Beautiful.',rew:'Rare Crate'},
  level:{name:'Growth Mindset',desc:'Reached level 2. Your mother would be mildly impressed.',rew:'3 stat points'},
  crate:{name:'Unboxing Influencer',desc:'Opened a loot crate on live television. Like, comment, perish.',rew:'Audience +1'},
  kills25:{name:'Statistically Concerning',desc:'Twenty-five kills. Our analysts would like a word.',rew:'Epic Crate'},
  clutch:{name:'Clutch Hydration',desc:'Drank a potion under 20% health. Delicious and medically necessary.',rew:'Potion'},
  boss:{name:'Wardenless',desc:'Defeated the Warden. He was mostly cape anyway.',rew:'Legendary Drop'},
  floor2:{name:'Going Down',desc:'Took the stairs. Elevators are for people with health insurance.',rew:'Audience +3'},
  idle:{name:'Professional Loiterer',desc:'Stood still for twenty seconds in a murder dungeon. Bold.',rew:'Nothing. Obviously.'},
  sponsor:{name:'Brand Ambassador',desc:'Filled the audience meter. You are now legally a product.',rew:'Sponsor Crate'},
};
const PRE={common:['Slightly Damp','Secondhand','Lukewarm','Off-Brand','Mostly Intact'],rare:['Reinforced','Suspiciously Clean','Well-Reviewed','Insured'],epic:['Furious','Haunted','Overclocked','Notarized'],legendary:['Overdue','Litigious','Unrepentant','Ratings-Grabbing']};
const BASE={weapon:['Pipe','Cleaver','Shovel','Rebar','Saw-Pipe'],armor:['Gauntlet','Vest','Hubcap Plate','Apron'],trinket:['Ring','Lucky Tooth','Badge','Pendant']};
const SUF={common:['',' of Mild Concern',''],rare:[' of Moderate Grip',' of the Second Opinion'],epic:[' of Late Fees',' of Bad Decisions'],legendary:[', Blade of Late Fees',' of the Final Episode',' of Prime Time']};
export function itemName(kind,rar,R){ const p=a=>a[(R()*a.length)|0]; return p(PRE[rar])+' '+p(BASE[kind])+p(SUF[rar]); }
