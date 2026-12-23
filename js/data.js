// All words, clues and spoken lines live here. Change a spoken line, delete its mp3 in audio/, then run tools/gen-audio.mjs.

// The plaque in the Welcome Hall: every child wrote their own name. n name, f font, c colour, b pen thickness.
// scrawl: shaky and scratched, with drips. stain / hand: blood on the card. The sixteenth card is blank... at first.
export const PLAQUE_TITLE = 'These kids never wanted to leave!';
export const PLAQUE_NAMES = [
  { n: 'Alicia', f: 'Gochi Hand', c: '#1d5fc0', b: 1.5 }, { n: 'Mark', f: 'Gaegu', c: '#22242a', b: 2.5 }, { n: 'Chaoqi', f: 'Indie Flower', c: '#7a35b0', b: 2 }, { n: 'Sheena', f: 'Nanum Pen Script', c: '#6a0909', b: 1.5, scrawl: 0.6, stain: [0.86, 0.24, 15] },
  { n: 'Tomas', f: 'Nanum Pen Script', c: '#4a4d55', b: 1.5 }, { n: 'Priya', f: 'Swanky and Moo Moo', c: '#d2620f', b: 3 }, { n: 'Oliver', f: 'Just Me Again Down Here', c: '#1b0c0a', b: 1.5, scrawl: 0.8, stain: [0.12, 0.8, 20] }, { n: 'Hana', f: 'Covered By Your Grace', c: '#0f7f86', b: 1, stain: [0.9, 0.82, 24] },
  { n: 'Yusuf', f: 'Loved by the King', c: '#6a0909', b: 3, scrawl: 0.9, stain: [0.88, 0.2, 18] }, { n: 'Beatrix', f: 'Indie Flower', c: '#1f55a8', b: 2, hand: [0.84, 0.62, 1.05, 0.5] }, { n: 'Davin', f: 'Gochi Hand', c: '#2c8a3c', b: 1.5 }, { n: 'Mei Lin', f: 'Reenie Beanie', c: '#1b0c0a', b: 2, scrawl: 0.7, stain: [0.5, 0.95, 13] },
  { n: 'Jinyi', f: 'Gaegu', c: '#a3301c', b: 2.5 }, { n: 'Ines', f: 'Just Me Again Down Here', c: '#740808', b: 2.5, scrawl: 1.1, hand: [0.12, 0.62, 1.1, -0.4] }, { n: 'Jun', f: 'Gochi Hand', c: '#7d0707', b: 2, scrawl: 1.3, stain: [0.84, 0.3, 34] },
];
export const KID_FONTS = [...new Set(PLAQUE_NAMES.map(k => k.f))];

// Seven rooms, seven doors. "voice" = the recorded clue, "clue" = the same clue in writing.
// "near" = good words that are close in meaning but do not open the door.
export const ROOMS = [
  {
    id: 1, name: 'Boiler Room', word: 'ROUGH', thing: 'The bricks',
    voice: 'What hides behind our happy posters? It is hard and red, and it scrapes your skin. How does it feel?',
    clue: 'Look behind the posters. It is hard and red, and it scratches your skin. How does it feel?',
    hint: 'Pull the posters off the wall. Look for red bricks.',
    touch: 'You move your hand over the red bricks. They are hard and they scratch your skin. The wall is rough, like sandpaper.',
    def: 'not smooth; it can scratch you', near: ['coarse', 'scratchy', 'bumpy', 'gritty', 'uneven', 'harsh', 'hard', 'grainy', 'sandy'],
    chart: [['ROUGH', 'not smooth; it can scratch you'], ['SHINY', 'bright, because light bounces off it'], ['DAMP', 'a little wet'], ['SOFT', 'easy to press; not hard']],
    decoys: {
      smooth: { word: 'SMOOTH', thing: 'White wall tiles', def: 'flat, with no bumps', touch: 'Your fingers slide over the tiles. There are no bumps. The tiles are smooth, like glass.' },
      flaky: { word: 'FLAKY', thing: 'Painted pipe', def: 'breaking off in thin, dry pieces', touch: 'The old paint comes off in thin, dry pieces. The pipe is flaky, like the outside of a croissant.' },
      scalding: { word: 'SCALDING', thing: 'Boiler door', def: 'so hot that it can burn you', touch: 'You touch the metal and quickly pull your hand away. It is much too hot! The door is scalding. It can burn your skin.' },
    },
  },
  {
    id: 2, name: 'Teddy Bear Room', word: 'FLUFFY', thing: 'The bear\'s stuffing',
    voice: 'Every teddy has a secret in its tummy. It is white, it is light, and it puffs up like a cloud. How does it feel?',
    clue: 'Every teddy has a secret in its tummy. It is white and light, like a cloud. How does it feel?',
    hint: 'One big bear has a zip on its tummy. Open it.',
    touch: 'You put your hand inside the bear\'s tummy. The stuffing is white, soft and very light. It is fluffy, like a cloud.',
    def: 'very soft, light and full of air', near: ['soft', 'puffy', 'light', 'airy', 'fuzzy', 'woolly', 'furry', 'cuddly', 'feathery'],
    chart: [['FLUFFY', 'very soft, light and full of air'], ['SOGGY', 'soft and full of water'], ['HEAVY', 'hard to lift'], ['STIFF', 'hard to bend']],
    decoys: {
      silky: { word: 'SILKY', thing: 'Red ribbon', def: 'soft, shiny and very smooth', touch: 'The ribbon slides through your fingers like water. It is soft, shiny and very smooth. It is silky.' },
      coarse: { word: 'COARSE', thing: 'Old sack', def: 'made of thick, rough threads', touch: 'The sack is made of thick, rough threads. They scratch your arm. The sack is coarse. It would make a terrible blanket!' },
      lumpy: { word: 'LUMPY', thing: 'Old cushion', def: 'full of hard pieces; not flat', touch: 'You press the old cushion. There are hard balls inside it. It is lumpy, and not nice to sit on.' },
    },
  },
  {
    id: 3, name: 'Machine Room', word: 'GREASY', thing: 'The chain',
    voice: 'Wake the machines first. Then touch the chain. It is black and shiny, and it will not wash off your fingers. How does it feel?',
    clue: 'Turn on the machines first. Then touch the chain. It is black and shiny, and it makes your fingers dirty. How does it feel?',
    hint: 'This door has no power. Find the breaker and pull it. The chain is behind the metal cover.',
    touch: 'You touch the chain. There is thick black oil on it. Your fingers are dirty and slippery now. The chain is greasy, like a pan after cooking.',
    def: 'covered with oil or fat', near: ['oily', 'slippery', 'slimy', 'sticky', 'dirty', 'smooth'],
    chart: [['GREASY', 'covered with oil or fat'], ['RUSTY', 'orange-brown, like old metal'], ['WARM', 'a little hot'], ['DUSTY', 'covered with dry, grey dirt']],
    decoys: {
      ridged: { word: 'RIDGED', thing: 'Handle', def: 'with raised lines on it', touch: 'You feel thin lines that stick up all around the handle. The handle is ridged. The lines stop your hand from slipping.' },
      icy: { word: 'ICY', thing: 'Steel machine', def: 'very, very cold', touch: 'The metal is so cold that it hurts. It is icy. Soon you cannot feel your fingertips.' },
      gritty: { word: 'GRITTY', thing: 'Tray of metal dust', def: 'full of tiny, hard pieces, like sand', touch: 'Tiny, hard pieces roll under your fingers. The tray is gritty, like sand in your shoes.' },
    },
  },
  {
    id: 4, name: 'Brush and Paint Shop', word: 'BRISTLY', thing: 'The broom',
    voice: 'Look up. I hang above you, but I clean below you. I have a thousand short, stiff hairs. How do I feel?',
    clue: 'Look up. I hang above you, but I clean the floor. I have a thousand short, hard hairs. How do I feel?',
    hint: 'Something hangs from the ceiling. Turn the handle on the wall to bring it down.',
    touch: 'You touch the end of the broom. It has hundreds of short, hard hairs. They push into your hand. The broom is bristly, like a big toothbrush.',
    def: 'covered with short, stiff hairs', near: ['spiky', 'prickly', 'hairy', 'scratchy', 'rough', 'stiff', 'coarse', 'pointy', 'brushy'],
    chart: [['BRISTLY', 'covered with short, stiff hairs'], ['FURRY', 'covered with soft hair, like a cat'], ['SHINY', 'bright, because light bounces off it'], ['TANGLED', 'full of knots']],
    decoys: {
      spongy: { word: 'SPONGY', thing: 'Paint sponge', def: 'soft, and it goes back to its shape after you press it', touch: 'You press the sponge. It goes flat, then slowly goes back to its old shape. It is spongy, like fresh cake.' },
      rubbery: { word: 'RUBBERY', thing: 'Work glove', def: 'easy to bend and stretch, like rubber', touch: 'You pull the glove. It bends and stretches, then jumps back. It is rubbery, like a balloon.' },
      crumbly: { word: 'CRUMBLY', thing: 'Piece of dry clay', def: 'easy to break into small pieces', touch: 'You pick up the dry clay. Small pieces break off and fall through your fingers. It is crumbly, like a biscuit.' },
    },
  },
  {
    id: 5, name: 'Doll Repair Room', word: 'JAGGED', thing: 'The broken mirror',
    voice: 'The dolls are all looking at it. Follow their eyes. It used to show your face. Now its edge can cut you. How does it feel?',
    clue: 'All the dolls are looking at it. Follow their eyes. You could see your face in it before. Now its edge can cut you. How does it feel?',
    hint: 'All the dolls look the same way. Pull the cloth off the thing they are watching.',
    touch: 'You carefully touch the edge of the broken mirror. It is not straight. It has many sharp points. The edge is jagged, like broken teeth.',
    def: 'with a rough edge and many sharp points', near: ['sharp', 'spiky', 'pointy', 'pointed', 'rough', 'uneven', 'broken', 'cracked'],
    chart: [['JAGGED', 'with a rough edge and many sharp points'], ['BLUNT', 'not sharp'], ['FLAT', 'with no high or low parts'], ['ROUNDED', 'with a curved edge']],
    decoys: {
      velvety: { word: 'VELVETY', thing: 'Red curtain', def: 'thick, soft and smooth', touch: 'The curtain is thick, soft and smooth. You want to touch it again. It is velvety, like the skin of a peach.' },
      wiry: { word: 'WIRY', thing: 'Doll\'s hair', def: 'thin, stiff and strong, like wire', touch: 'The doll\'s hair is thin and stiff. When you bend it, it jumps back. It is wiry. It feels like metal, not hair.' },
      leathery: { word: 'LEATHERY', thing: 'Old suitcase', def: 'strong and thick, but you can bend it', touch: 'The old suitcase is strong and has many lines on it. It bends a little when you push it. It is leathery, like an elephant\'s skin.' },
    },
  },
  {
    id: 6, name: 'Colour Mixing Room', word: 'VISCOUS', thing: 'The liquid in tank three', say: 'VISS-kuss',
    voice: 'Three tanks. Two of them hold dye. One does not. It is thicker than water, and there is some inside you, too. How does it feel?',
    clue: 'There are three tanks. Two of them have dye (colour for cloth) in them. One does not. It is thicker than water, and you have some inside you, too. How does it feel?',
    hint: 'Turn the tap on each tank. The one you want comes out very slowly.',
    touch: 'You put your fingers under the tap. The dark red liquid is warm and thick. It moves very slowly, like honey. It is viscous. This is not dye. It is blood.',
    def: 'thick and slow to move, like honey', near: ['thick', 'sticky', 'gooey', 'slimy', 'heavy', 'warm', 'wet', 'slow'],
    chart: [['VISCOUS', 'thick and slow to move, like honey'], ['WATERY', 'thin, like water'], ['BUBBLY', 'full of bubbles'], ['GRAINY', 'full of tiny, hard pieces']],
    decoys: {
      sticky: { word: 'STICKY', thing: 'Glue', def: 'it stays on things that touch it', touch: 'You put one finger in the glue. When you pull it away, the glue holds on to your skin. It is sticky.' },
      runny: { word: 'RUNNY', thing: 'Blue dye', def: 'thin and quick to move, like water', touch: 'The blue dye runs quickly over your hand and falls on the floor. It is runny, like water.' },
      powdery: { word: 'POWDERY', thing: 'Bowl of dry dye', def: 'like very soft, dry dust', touch: 'Your fingers go into soft, dry dust. It stays on your skin. The dry dye is powdery, like flour.' },
    },
  },
  {
    id: 7, name: 'Present Room', word: 'CLAMMY', thing: 'The hand in the box',
    voice: 'One of these presents is alive. Listen for it. Open it. Then hold its hand. How does it feel?',
    clue: 'One of these presents is alive. Listen for it and open it. Then hold its hand. How does it feel?',
    hint: 'One present shakes, and you can hear its heart. Stand close and listen.',
    touch: 'You hold the hand. It is cold and a little wet. It sticks to your skin. The hand is clammy, like the hand of a very scared person.',
    def: 'cold, a little wet and a little sticky', near: ['damp', 'cold', 'sweaty', 'sticky', 'wet', 'slimy', 'cool', 'rubbery'],
    chart: [['CLAMMY', 'cold, a little wet and a little sticky'], ['DRY', 'with no water'], ['WARM', 'a little hot'], ['HAIRY', 'covered with hair']],
    decoys: {
      slimy: { word: 'SLIMY', thing: 'Wet pipe', def: 'wet, thick and slippery', touch: 'There is something wet and thick on the pipe. It slides between your fingers. It is slimy, like a snail, and it smells bad.' },
      bumpy: { word: 'BUMPY', thing: 'Bubble wrap', def: 'covered with small round lumps', touch: 'You feel many small, round lumps under your fingers. Pop! One of them breaks. The bubble wrap is bumpy.' },
      prickly: { word: 'PRICKLY', thing: 'Christmas wreath', def: 'covered with small, sharp points', touch: 'You touch the green leaves. Many small, sharp points push into your skin. The wreath is prickly, like a cactus.' },
    },
  },
];

// Official Fish Audio library voices.
export const VOICES = {
  boss: 'fa4c9eb3dccc4806b382b40d61c6b10a',   // Sawyer: the supervisor on the phone
  host: 'd16c5ee7505e4403b1f56b3d4d6aadc3',   // Graham: the factory show host
  doll: '32f5f7b797364dbd8ffcb0b048b584a7',   // Cursed Doll
  child: 'a3d56467a193409984ce245f8f371c9a',  // Noah
};

// Spoken lines. Words in [brackets] are Fish emotion tags: they are acted, never spoken or shown.
export const LINES = {
  call: { v: 'boss', t: '[casual, talking on the phone] Hey there. [hesitant] Since it\'s, um, your first time here, you might want to know a few things. This place is abandoned, as you can see. [uneasy] Electricity might act a little weird. If that happens, just look for the breaker reset. [lowering voice, nervous] And if you see things that move, just ignore them. It could be old toys still wandering around. [long pause] [awkward] Well... yeah. [forced cheerful] Good luck for your first night shift. [chuckling nervously] Hehehe.' },
  show: { v: 'host', t: '[excited, cheerful theme park host] Hello, hello, HELLO, boys and girls! Welcome to Packem Toys! [warm] We make the softest, squishiest, cuddliest friends in the whole wide world! [playful] Go on, reach out and touch them! Feel that fluffy fur! [delighted] Give them a great big squeeze! [excited] They love to be held, and they will never, ever let you go!' },
  jam: { v: 'host', t: '[excited, cheerful theme park host] You will never want to stop playing with them!' },
  back: { v: 'host', t: '[flat, slow, sinister] Welcome... back.' },
  there: { v: 'doll', t: '[whispering slowly] There you are.' },
  play: { v: 'doll', t: '[singsong whisper] Come and play with us.' },
  hold: { v: 'doll', t: '[whispering, sad] Nobody holds me any more.' },
  giggle: { v: 'doll', t: '[giggling softly] Hee hee hee hee.' },
  stay: { v: 'child', t: '[whispering] Stay. Stay with us.' },
  leave: { v: 'child', t: '[whispering, sad] We did want to leave.' },
  jester: { v: 'host', t: '[manic laughing] Ha ha ha ha! [shouting] Surprise!' },
  hug: { v: 'host', t: '[low, slow growl] Hug... me.' },
  ok1: { v: 'host', t: '[cheerful] Correct! What clever fingers you have!' },
  ok2: { v: 'host', t: '[delighted] That is right! In you go!' },
  ok3: { v: 'host', t: '[quiet, pleased, sinister] Good. Come closer.' },
  no1: { v: 'host', t: '[disappointed, sweet] Oh dear. That is not how it feels.' },
  no2: { v: 'host', t: '[flat, cold] Wrong. Touch it again.' },
  no3: { v: 'doll', t: '[whispering] They moved.' },
  // the maze behind door seven
  mz_in: { v: 'host', t: '[quiet, warm, sinister theme park host] Seven doors! Well done. [slow, creepy] But you have not met everybody yet.' },
  mz_go: { v: 'host', t: '[excited, shouting theme park host] Wake up, everyone! Our friend is leaving! [delighted] Who wants a great big hug?' },
  mz_run: { v: 'boss', t: '[panicked, talking on the phone] Hey! Can you hear me? Do not let them hug you! [shouting] Run! [breathing fast] Look for the green arrows. They go to the exit!' },
  mz_wait: { v: 'child', t: '[whispering, sad] Wait for us. Please wait.' },
  mz_soft: { v: 'doll', t: '[singsong whisper] Do not run. We are so soft.' },
  mz_behind: { v: 'doll', t: '[whispering slowly] Look behind you.' },
  mz_wrong: { v: 'host', t: '[playful, sinister] Oh dear. The exit is not that way.' },
  mz_hug: { v: 'host', t: '[soft, warm, sinister] There, there. [slow, low whisper] A big, soft hug. For ever.' },
  mz_dead: { v: 'doll', t: '[whispering slowly] Now you will never want to leave.' },
  mz_again: { v: 'host', t: '[cheerful theme park host] You came back! [excited] They missed you so much!' },
  mz_out: { v: 'host', t: '[shouting, desperate, angry] No! Come back! You did not say goodbye!' },
  end: { v: 'boss', t: '[surprised, talking on the phone] Oh! You\'re, um, you\'re still there? [nervous chuckle] Nobody ever picks up in the morning. [hesitant, quiet] Listen. That plaque on the wall. Don\'t look at it. Just, uh, just walk out of the front door. [forced cheerful] Same time tomorrow? [chuckling nervously] Hehehe.' },
};
const PA = ['[cheerful theme park host] ', '[cheerful theme park host] ', '[tired theme park host] ', '[quiet, playful, creepy] ', '[whispering, creepy] ', '[quiet, slow, sinister] ', '[whispering slowly, sinister] '];
const NUM = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];
for (const r of ROOMS) {
  LINES['pa' + r.id] = { v: 'host', t: PA[r.id - 1] + `Door ${NUM[r.id - 1]}! ` + r.voice };
}

export const clean = t => t.replace(/\[[^\]]*\]\s*/g, '').trim();

// Chinese subtitles, one for each piece of the English subtitle (see chunk() in audio.js)
export const ZH = {
  call: ['你好啊。呃，既然你是第一次来这里，有几件事你最好先知道。', '你也看到了，这个地方已经废弃了。这里的电可能会有点不正常。', '如果停电了，找到电闸，把它重新合上就行。', '要是看到有东西在动，别理它们。', '可能只是些旧玩具还在到处走。嗯……就这样。', '祝你第一次夜班好运。嘿嘿嘿。'],
  show: ['你好，你好，小朋友们，大家好！欢迎来到 Packem 玩具厂！', '我们制作全世界最柔软、最有弹性、最可爱的玩具朋友！', '来吧，伸出手摸一摸！感受一下毛茸茸的毛！', '用力抱一抱它们！它们喜欢被抱着，而且永远、永远不会放开你！'],
  jam: ['你会一直想和它们玩，永远不想停！'], back: ['欢迎……回来。'], there: ['原来你在这里。'], play: ['来和我们一起玩吧。'], hold: ['再也没有人抱我了。'], giggle: ['嘻嘻嘻嘻。'], stay: ['留下来。留下来陪我们。'], leave: ['我们其实很想离开。'], jester: ['哈哈哈哈！惊喜！'], hug: ['抱……抱我。'],
  ok1: ['答对了！你的手指真聪明！'], ok2: ['没错！请进吧！'], ok3: ['很好。再靠近一点。'], no1: ['哎呀。摸起来不是这种感觉。'], no2: ['错了。再摸一次。'], no3: ['它们动了。'],
  end: ['哦！你，呃，你还在啊？早上从来没有人接电话。', '听着。墙上那块名字牌，不要看它。', '你就，呃，从前门走出去就好。明天同一时间见？', '嘿嘿嘿。'],
  mz_in: ['七扇门都打开了！做得好。不过，你还没有见过所有的朋友呢。'], mz_go: ['大家快醒醒！我们的朋友要走了！谁想要一个大大的拥抱？'],
  mz_run: ['喂！你能听见吗？别让它们抱住你！', '快跑！找绿色的箭头。箭头会带你去出口！'],
  mz_wait: ['等等我们。请等一等。'], mz_soft: ['别跑。我们很软的。'], mz_behind: ['看看你的后面。'], mz_wrong: ['哎呀。出口不在那边。'], mz_hug: ['乖，乖。一个又大又软的拥抱。永远抱着你。'], mz_dead: ['现在，你永远都不会想离开了。'], mz_again: ['你回来啦！它们好想你！'], mz_out: ['不！回来！你还没有说再见！'],
  pa1: ['一号门！我们快乐的海报后面藏着什么？', '它又硬又红，还会刮你的皮肤。它摸起来怎么样？'],
  pa2: ['二号门！每只泰迪熊的肚子里都有一个秘密。', '它是白色的，很轻，蓬起来像一朵云。', '它摸起来怎么样？'],
  pa3: ['三号门！先唤醒机器，再摸一摸链条。', '它又黑又亮，沾在手指上洗不掉。', '它摸起来怎么样？'],
  pa4: ['四号门！抬头看。我挂在你的上方，却清扫你的脚下。', '我有一千根又短又硬的毛。我摸起来怎么样？'],
  pa5: ['五号门！娃娃们都在看着它。跟着它们的目光找。', '它以前能照出你的脸。现在它的边缘会割伤你。', '它摸起来怎么样？'],
  pa6: ['六号门！这里有三个罐子。两个装着染料，一个不是。', '它比水更稠，你的身体里也有一些。', '它摸起来怎么样？'],
  pa7: ['七号门！这些礼物中有一个是活的。仔细听，找到它。', '打开它，然后握住它的手。它摸起来怎么样？'],
};
