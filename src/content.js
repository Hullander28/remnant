// The Host's lines, broadcast moments and item names. All original.
export const HOST={
  floorStart:["Welcome back, viewers! Fresh meat on Floor One. Let's see how long this one lasts. I've got the under at four minutes.","Contestant, the stairwell is somewhere on this floor and it seals when that clock hits zero. Nobody told you? I'm telling you now. Very fair.","Floor Two! Same smell, worse residents. Our legal team says you signed for this."],
  firstKill:["First blood! The audience gasped. One of them fainted. We're counting that as engagement.","Look at that, a kill. Our sponsors just exhaled for the first time this season."],
  kill:["Another one tidied up. The cleaning crew sends its regards.","That's going in the montage. Probably the blooper part, but still.","Efficient. Unsettling. Very marketable."],
  combo:["A three-hit chain! Somebody's been reading the manual. We don't have a manual. Impressive.","Combo! The chat is typing in all capitals."],
  lowHealth:["Your health is looking a little... honest. Maybe drink something red. Not the floor puddles.","Medical says you're 'technically fine.' Medical also says they'd like to leave early.","Oh, you're bleeding. The ratings love it when you bleed. Please do it near a camera."],
  levelUp:["Level up! You're now slightly less disposable. Spend those points before you forget how numbers work.","Ding! That's the sound of personal growth. Also the sound of the microwave in the booth."],
  crate:["A prize crate! Remember kids, gambling is bad, unless it's televised.","Ooh, a prize crate. Hold it up to the drone. No, the other drone."],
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
  seasonDone:["The Sovereign Remnant falls and the throne is empty at last! Fifteen floors, one champion. That's the season, folks. Same dungeon, next season. Probably."],
  floor2Done:["You made it to the bottom of Floor Two! That's where our budget ran out. Stay tuned for Floor Three."],
  dodge:["Rolled right through it! The insurance adjuster is weeping with joy."],
};
export const ACH={
  firstKill:{name:'Introductory Violence',desc:'You hurt something on purpose. Character development!',rew:'Bronze Crate'},
  combo:{name:'Three Is A Crowd',desc:'Landed a full three-hit chain. Your arm is very proud of itself.',rew:'Audience +2'},
  dodge:{name:'Rolling Disclaimer',desc:'Dodged through an attack. Your knees filed a formal complaint.',rew:'Audience +2'},
  bomb2:{name:'Collateral Enthusiast',desc:'Two kills with one bomb. Environmentally irresponsible. Beautiful.',rew:'Rare Crate'},
  level:{name:'Growth Mindset',desc:'Reached level 2. Your mother would be mildly impressed.',rew:'3 stat points'},
  crate:{name:'Curiosity Tax',desc:'Opened a prize crate on live television. The lawyers have been notified.',rew:'Audience +1'},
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

// ---------------- Phase 1: difficulty curve, materials, shop, workbench, weapon levels ----------------
// DIFFICULTY TABLE. One row per floor; floors past the table extrapolate from the last row.
//  hp/dmg = enemy health/damage multipliers · atk = enemy wind-up and cooldown multiplier (higher = slower, easier)
//  pack = enemies per room multiplier · elite = chance an enemy is an elite · timer = seconds before the stairwell seals
//  odds = item rarity weights [common, rare, epic, legendary] · mats = material drop weights · drop = material drop chance per kill
// Dec 13 difficulty bump (+15-20%): hp/dmg up, denser packs, more elites, slightly faster enemies (lower atk), boss = boss HP+damage multiplier, bossCd = boss gap between attacks (lower = shorter gaps; telegraph wind-ups unchanged)
// Dec 14: +15% difficulty incl. bosses (boss 1.265 -> 1.455, floor 1 Warden 1.366; hp/dmg x1.15, pack/elite x1.07; floor 1 only +8%/+4%) and gold drops x0.8 (Steven: grind a little).
// GD-8 (Dec 15, Steven: 'take gold way down, I want to grind to max things out'): gold column x0.30, F11+ growth 1.05/floor (was 1.2); sellValue is val*0.15 in main.js.
export const FLOORS=[
  {floor:1, hp:0.84, dmg:0.78, atk:1.24, pack:0.73, elite:0.021, boss:1.366, bossCd:0.80, timer:1350, xp:1.0, gold:0.240, drop:0.55, odds:[72,23,4.4,0.6], mats:{scrap:40,bone:34,cloth:22,gear:4,core:0.6}},
  {floor:2, hp:1.39, dmg:1.26, atk:1.05, pack:1.05, elite:0.075, boss:1.455, bossCd:0.80, timer:1230, xp:1.4, gold:0.312, drop:0.6,  odds:[58,30,9.5,2.5], mats:{scrap:34,bone:30,cloth:20,gear:13,core:2.5}},
  {floor:3, hp:1.93, dmg:1.67, atk:0.94, pack:1.23, elite:0.139, boss:1.455, bossCd:0.80, timer:1170, xp:1.8, gold:0.408, drop:0.65, odds:[45,34,15,6],    mats:{scrap:28,bone:26,cloth:19,gear:20,core:5}},
  {floor:4, hp:2.53, dmg:2.07, atk:0.87, pack:1.39, elite:0.193, boss:1.455, bossCd:0.80, timer:1110,  xp:2.3, gold:0.528, drop:0.7,  odds:[34,36,21,9],    mats:{scrap:24,bone:22,cloth:18,gear:24,core:8}},
  {floor:5, hp:3.20, dmg:2.47, atk:0.80, pack:1.55, elite:0.246, boss:1.455, bossCd:0.80, timer:1050,  xp:2.9, gold:0.672, drop:0.75, odds:[25,36,26,13],   mats:{scrap:20,bone:20,cloth:16,gear:28,core:12}},
  {floor:6, hp:3.68, dmg:2.82, atk:0.76, pack:1.63, elite:0.278, boss:1.455, bossCd:0.80, timer:990, xp:3.5, gold:0.816, drop:0.78, odds:[18,34,30,18],   mats:{scrap:17,bone:18,cloth:14,gear:30,core:16}},
  {floor:7, hp:4.20, dmg:3.16, atk:0.73, pack:1.69, elite:0.310, boss:1.455, bossCd:0.80, timer:960, xp:4.1, gold:0.960, drop:0.80, odds:[12,32,34,22],   mats:{scrap:15,bone:16,cloth:12,gear:32,core:20}},
  {floor:8, hp:4.71, dmg:3.51, atk:0.70, pack:1.75, elite:0.342, boss:1.455, bossCd:0.80, timer:930, xp:4.8, gold:1.104, drop:0.82, odds:[8,28,36,28],    mats:{scrap:13,bone:14,cloth:10,gear:34,core:25}},
  {floor:9, hp:5.23, dmg:3.85, atk:0.67, pack:1.82, elite:0.374, boss:1.455, bossCd:0.80, timer:900, xp:5.4, gold:1.248, drop:0.84, odds:[6,26,38,30],  mats:{scrap:11,bone:12,cloth:9,gear:36,core:30}},
  {floor:10, hp:5.75, dmg:4.20, atk:0.64, pack:1.88, elite:0.407, boss:1.455, bossCd:0.80, timer:870, xp:6.1, gold:1.416, drop:0.86, odds:[4,24,38,34],  mats:{scrap:10,bone:10,cloth:8,gear:38,core:34}}];
export function floorRow(n){ const i=Math.max(1,n|0); if(i<=FLOORS.length) return FLOORS[i-1]; const L=FLOORS[FLOORS.length-1], k=i-FLOORS.length;
  return {...L,floor:i,hp:L.hp*Math.pow(1.22,k),dmg:L.dmg*Math.pow(1.15,k),pack:Math.min(2.0,L.pack+0.05*k),elite:Math.min(0.45,L.elite+0.03*k),timer:Math.max(780,L.timer-30*k),xp:L.xp*Math.pow(1.2,k),gold:L.gold*Math.pow(1.05,k)}; }
export const MATS={scrap:{name:'Scrap',css:'#b4bcc6',color:0x9aa3ad},bone:{name:'Bone',css:'#e8dcc0',color:0xe0d4b0},cloth:{name:'Cloth',css:'#c9876a',color:0xa8634a},gear:{name:'Gears',css:'#e0b04a',color:0xd9a93a},core:{name:'Glowing Core',css:'#6ff5e4',color:0x5ff0e0}};
export const MAT_IDS=['scrap','bone','cloth','gear','core'];
// workbench builds: each level lists its material cost; turret is a repeatable item
export const BUILDS={
  pouch:  {name:'Potion Pouch',  desc:l=>'Carry '+[3,5,7][l]+' → '+[5,7][l]+' potions', max:2, cost:[{scrap:3,cloth:5},{scrap:6,cloth:9,gear:2}]},
  lantern:{name:'Brighter Lantern',desc:l=>'Light radius +'+(l+1)*25+'%', max:3, cost:[{scrap:4,gear:1},{scrap:6,gear:3},{gear:5,core:1}]},
  bombs:  {name:'Bomb Bandolier', desc:l=>'Carry '+[3,5,7][l]+' → '+[5,7][l]+' bombs', max:2, cost:[{scrap:5,cloth:3},{scrap:8,gear:3}]},
  plating:{name:'Armor Plating',  desc:l=>'+'+(l+1)*4+' armor (total)', max:3, cost:[{scrap:6,bone:2},{scrap:8,bone:4,gear:2},{gear:4,core:1}]},
  kennel: {name:'Wick\'s Kennel', desc:l=>'Wick bites '+['+50%','+100%'][l]+' harder', max:2, cost:[{bone:6,cloth:4},{bone:10,gear:3,core:1}]},
  turret: {name:'Clockwork Turret',desc:()=>'Deployable: shoots nearby enemies for 20 s (T / inventory)', max:99, repeat:true, cost:[{scrap:5,gear:2}]} };
export const BUILD_IDS=['pouch','lantern','bombs','plating','kennel','turret'];
// weapon levels 1..10: +12% damage per level; milestones add effects
export const WEAPON={max:10, dmgPer:0.12, fx:{3:'Bleed',5:'Wide Spin',7:'Fire Edge',10:'Chain Shock'},
  fxDesc:{3:'Hits make enemies bleed',5:'Spin finisher reaches much wider',7:'Hits burn with extra fire damage',10:'Hits arc lightning to nearby enemies'},
  cost(l){ return {gold:Math.round(20*l*l), mats:Object.fromEntries(Object.entries({scrap:2+l, bone:l>=3?l-2:0, gear:l>=4?Math.floor(l/2):0, core:l>=7?(l>=9?2:1):0}).filter(e=>e[1]>0))}; } };
export const BUFFS={
  courage:{name:'Liquid Courage',desc:'+20% damage for the next floor',base:55},
  wax:{name:'Grave Wax',desc:'+8 armor for the next floor',base:50},
  oil:{name:'Stopwatch Oil',desc:'+2:00 on the next floor\'s clock',base:45},
  teeth:{name:'Gilded Teeth',desc:'+50% gold found on the next floor',base:60} };
export const MERCHANT={name:'OSSIAN FELL',title:'Purveyor of Pre-Owned Goods',
  hello:['Welcome, welcome. Everything here belonged to someone braver than you.','Ah, a returning customer. My favourite kind. The other kind doesn\'t return.','Mind the coffin. It\'s not for sale. Yet.'],
  buy:['Splendid. No refunds, no receipts, no questions.','A fine choice. Its last owner said the same thing.','Sold! I\'ll put the kettle on for your next visit. Probably.'],
  sell:['I\'ll take it. Smells faintly of victory. And feet.','Lovely. I\'ll polish the teeth marks off.','Hm. Worth more than you, at current rates.'],
  broke:['Your pockets are lying to you, friend.','Credit? Down here? You\'ll be dead by the time the interest compounds.'],
  reroll:['New stock! Freshly un-buried.','Let me check the back. The back is a hole.'] };
HOST.safeEnter=['Commercial break! Our contestant may now shop, nap, and hammer things. Viewers, please enjoy this footage of a man counting bones.','Back in the safe house. Remember, folks: nothing down here is safe. The name is a marketing decision.','Safe house! Rest up, Lucky. The audience is getting snacks. So is the floor below.'];

// Host lines for floors 3-5, shown as small toasts (the Host box stays out of gameplay)
export const FLOORHOST={
  3:{start:["Floor Three: the Reliquary Halls. Mind the bell plates, they ring for you.","Candles, choir, crushing silence. Our art department outdid itself."],
     boss:["Please rise for THE CANTOR. Find the gaps in the hymn, or join the choir.","THE CANTOR takes the stage! Hum along. Or dodge. Dodging is better."],
     phase:["The Cantor hits the high notes now. Faster rings, smaller gaps!"],
     dead:["The Cantor's last note! Standing ovation. Stairwell's open.","That's a wrap on the hymn. Take a bow and take the stairs."]},
  4:{start:["Floor Four: the Slag Foundry. Watch the vents. They hiss before they bite.","Welcome to the Foundry! It's a dry heat. A molten, dry heat."],
     boss:["Here comes THE SMELTER! Stay out of the glowing puddles, champ.","THE SMELTER is hungry for scrap, and you look like scrap."],
     phase:["The Smelter's running hot! More slag, faster charges!"],
     dead:["The Smelter's gone cold! Ratings: red hot. Stairwell's open.","Furnace out! Somebody sweep up the slag. Stairwell's open."]},
  5:{start:["Floor Five: the Hollow Court. The season finale. Watch the chandeliers.","The throne room! Please don't touch the drapes, they're rented."],
     boss:["All hail THE HOLLOW KING! Watch the red sweep. It means exactly what you think.","THE HOLLOW KING rises! Our finale, live and very sharp."],
     phase:["The King's crown blazes! Phase two, viewers. Hold onto something."],
     dead:["THE HOLLOW KING FALLS! The court is empty. Stairwell's open.","Long live... nobody! The King is down. Take the stairs, champ, there's more below."]},
  6:{start:["Floor Six: the Bramble Crypt. The roots have been busy. So have the flowers.","Welcome to the Bramble Crypt! Please don't smell the flowers. Seriously."],
     boss:["Meet THE BRIAR MATRON! She's been growing this speech for a century.","THE BRIAR MATRON blooms! Mind the roots, mind the spores, mind your manners."],
     phase:["The Matron's in full bloom! Thicker roots, tighter spores!"],
     dead:["The Matron wilts! Compost the audience. Stairwell's open.","She's been pruned! Nice work. Stairwell's open."]},
  7:{start:["Floor Seven: the Frostbound Nave. The bells froze mid-toll. Try not to join them.","Brr! The Nave is lovely this time of year. Every time of year, actually."],
     boss:["RIMEFANG descends! Stay off the ice and out of the breath.","RIMEFANG takes the nave! Watch the sky for icicles, champ."],
     phase:["Rimefang's frenzied! Faster lunges, wider breath!"],
     dead:["Rimefang shatters! Ratings are cool. Stairwell's open.","Thawed out! Stairwell's open."]},
  8:{start:["Floor Eight: the Starless Observatory. Every star on the chart went out. Let's find out why.","Welcome to the Observatory! The view is terrible. That's rather the point."],
     boss:["THE ASTRONOMER charts your doom! Mind the meteors and the pull!","THE ASTRONOMER has you in his lens. Move, champ!"],
     phase:["The Astronomer's chart is nearly complete! Faster meteors, wider novas!"],
     dead:["The last star goes out... and yours doesn't! Stairwell's open.","The chart is burned! Take a bow. Stairwell's open."]},
  9:{start:["Floor Nine: the Drowned Archive. Mind the puddles. They rise, and they don't let go.","Welcome to the Archive! Overdue books, underwater readers."],
     boss:["THE DROWNED ARCHIVIST opens his tome! Dodge the pages, outrun the flood.","Silence in the library! THE DROWNED ARCHIVIST is reading your file."],
     phase:["The Archivist's turning pages faster! Double slams, wider floods!"],
     dead:["The Archivist is shelved for good! Stairwell's open.","Book closed! Stairwell's open, champ."]},
  10:{start:["Floor Ten: the Ember Tithe. The cathedral's on fire and the collection plate is still coming round.","Welcome to the Tithe! Watch the rafters. They're not holding up the roof much longer."],
     boss:["Rise for THE EMBER PRELATE! He collects in coals.","THE EMBER PRELATE takes the pulpit! Live and very hot."],
     phase:["The Prelate spreads his wings! Here comes the dash. Burning puddles everywhere!"],
     dead:["THE EMBER PRELATE FALLS! The collection's over. Stairwell's open... and it goes deeper.","The plate is empty! Take the stairs, champ. Two floors left."]},
  11:{start:["Floor Eleven: the Bone Orchard. Pale trees, shallow graves. Nothing here stays down.","Welcome to the Orchard! Don't pick the fruit. Don't step on the roots. Don't look down."],
     boss:["THE PALE GARDENER tends his rows! Watch the roots and the seed pods.","Here comes THE PALE GARDENER. He prunes champions."],
     phase:["The Gardener's in full harvest! Faster roots, thicker spores!"],
     dead:["The Gardener is mulch! Stairwell's open. One floor to go.","Harvest's over! Take the stairs, champ. The clock is ticking."]},
  12:{start:["Floor Twelve: the Clockwork Ossuary. Brass and bone, wound tight. Mind the rhythm.","The season finale! Every crusher is on a beat. Learn it or wear it."],
     boss:["THE HOROLOGIST winds the final hour! Watch the hands sweep and the gears fall.","THE HOROLOGIST is counting down. Yours, specifically."],
     phase:["The Horologist skips time! Faster hands, double chimes!"],
     dead:["THE HOROLOGIST STOPS! Time's up for him! Stairwell's open. Three floors to go.","The last clock stops! Take the stairs, champ. It goes deeper."]},
  13:{start:["Floor Thirteen: the Mirror Gallery. Every frame holds someone. Not always you.","Welcome to the Gallery! If your reflection waves first, run."],
     boss:["THE VANITY steps out of the glass! Hit the real one, champ.","All eyes on THE VANITY. She's already admiring herself."],
     phase:["The Vanity splits! Find the one that isn't glass!"],
     dead:["The Vanity shatters! Seven years' bad luck... for her. Stairwell's open.","Mirror, mirror, on the floor! Stairwell's open."]},
  14:{start:["Floor Fourteen: the Storm Spire. Keep moving. The sky is aiming.","Welcome to the Spire! Standing still is a choice. A shocking one."],
     boss:["THE CONDUCTOR raises his baton! The storm plays on his count.","Take your seats! THE CONDUCTOR is about to bring the house down."],
     phase:["Fortissimo! The Conductor's storm is at full volume!"],
     dead:["The Conductor takes his final bow! Stairwell's open. One floor left.","Curtain! The storm is over. Take the stairs, champ."]},
  15:{start:["Floor Fifteen: the Remnant Throne. Everything that fell down here ends up in one place.","Our grand finale! Mind the sigils, champ. They've been waiting for you."],
     boss:["Kneel for THE SOVEREIGN REMNANT! Our finale, three acts, no intermission.","THE SOVEREIGN REMNANT rises from the throne. Everything ends here."],
     phase:["The Sovereign's armour cracks! Something worse is underneath!"],
     dead:["THE SOVEREIGN REMNANT FALLS! What a finale! The stairwell to glory is open!","The throne is empty! Take the stairs, champ, you've earned it."]}
};
