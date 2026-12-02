
//Based on poeticware version 2.0 by Shihab Mian(2026)

let narrative;
let stageIndex = 0;
let currentBlanks = [];
let previousBlanks = [];
let currentText = "";
let currentSessionHistory = [];
let level = []; 
let currentRef = [];
let refPassage = [];

const bookRef = {
  0: "Death's Master by Tanith Lee",
  1: "Death's Master by Tanith Lee",
  2: "Death's Master by Tanith Lee",
  3: "Things by Ursula K Le Guin",
  4: "Neveryona by Samuel R Delany", 
  5: "Semley's Necklace by Ursula K Le Guin",
  6: "Neveryona by Samuel R Delany",
  7: "Neveryona by Samuel R Delany",
  8: "Neveryona by Samuel R Delany",
  9: "Neveryona by Samuel R Delany",
  10: "Neveryona by Samuel R Delany",
  11: "Neveryona by Samuel R Delany",
  12: "The Word of Unbinding by Ursula K Le Guin"
}

// sticky categories: once they are chosen, they remain the same for the rest of the run----
const STICKY_CATEGORIES = ["deity", "name", "monster", "npc"];
let lockedChoices = {};

// each category and the corresponding color they will be shown in
const CATEGORY_COLORS = {
  adjective: "#ff7700",
  things: "#ff7700",
  verbed: "#ff7700",
  verbing: "#ff7700",
  verb: "#ff7700",
  place: "#ff7700",
  groups: "#ff7700",
  groups2: "#ff7700",
  bad_feeling: "#ff7700",
  deity: "#ae00ff",
  weapon: "#ff7700",
  action1: "#ff7700",
  action2: "#27862d",
  action3: "#03f703",
  action4: "#54a73d",
  action5: "#aef269",
  action6: "#00ff26",
  action7: "#99d457",
  jewel: "#ff7700",
  good: "#ff7700",
  gift: "#ff7700",
  name: "#ae00ff",
  monster: "#ae00ff"
};


function categoryColor(cat) {
  if (CATEGORY_COLORS[cat] !== undefined) {
    return CATEGORY_COLORS[cat];
  } else {
    return "#ae00ff";
  }
}

const LOCKED_COLOR = "#ddffde";

// ---- p5 v2: async setup, awaits the JSON before anything renders ----
async function setup() {
  noCanvas(); // this gets rid of the little bit of extra canvas that html saves for p5
  narrative = await loadJSON("narrative.json");
  // to debug specific stages input index number here
  // when ready it should be loadStage(stageIndex)
  

  for (let i = 0; i < 12; i++) {
    bookGen();
    }
  
  narrative.level = level;
  console.log(narrative.level);
  console.log(currentRef);
  console.log(bookRef[currentRef[0]]);
  loadStage(stageIndex);
}



function bookGen(){
  //Max's weird book inputs and attempts 
  const bookNumber = Math.floor(Math.random() * narrative.rawBook.length);
  currentRef.push(bookNumber);
  const bookPassages = narrative.rawBook[bookNumber].split(".");
  const bookOne = narrative.rawBook[bookNumber].split(".");
  const passageOne = bookOne[Math.floor(Math.random() * bookOne.length)]
  //const passageTwo = bookTwo[Math.floor(Math.random() * bookTwo.length)]
  //const passageThree = bookThree[Math.floor(Math.random() * bookThree.length)]
  //level.push(`${passageOne} <br /> ${passageTwo} <br /> ${passageThree}!`);
  level.push(`${passageOne}`);
}


// parses each character of the "stage" string, finds the curly bracket, returns the contents of the curly bracket & that words position in the string and also returns the "cleaned" string with the blanks (content of curly braces) removed
function extractBraces(str) {
  let read = "";
  const contents = [];

  let i = 0;
  while (i < str.length) {
    if (str[i] === "{") {
      i++;
      let inner = "";
      while (i < str.length && str[i] !== "}") {
        inner += str[i];
        i++;
      }
      i++;
      contents.push({ text: inner, position: read.length });
    } else {
      read += str[i];
      i++;
    }
  }
  //console.log(read)
  //console.log(contents)
  return { read, contents };
}

// fills a template's blanks with random word pulled from the corresponding word bank category in the json database
// locked categories always use their locked word instead of rolling & default to the greyed out category to show that the choice
// used to be there, but is now locked in
function generateFromTemplate(template, wordBank) {
  const { read, contents } = extractBraces(template);

  let output = "";
  let c = 0;
  const blanks = [];

  for (const blank of contents) {
    output += read.slice(c, blank.position);
    c = blank.position;

    const category = blank.text;
    let word;

    if (lockedChoices[category] !== undefined) {
      word = lockedChoices[category];
    } else {
      const pool = wordBank[category];
      if (pool) {
        word = pool[Math.floor(Math.random() * pool.length)];
      } else {
        word = category;
      }
    }

    blanks.push({ category, word, start: output.length, length: word.length });
    output += word;
  }

  output += read.slice(c);
  //console.log(currentBlanks)
  return { text: output, blanks };
}

// rerolls one blank in place, shifting later blanks' positions
// locked categories can't be rerolled anymore
function rerollBlank(text, blanks, idx) {
  const b = blanks[idx];

  if (lockedChoices[b.category] !== undefined) {
    return { text, blanks }; // already locked in — no-op
  }

  const pool = narrative.words[b.category];
  if (!pool || pool.length < 2) return { text, blanks };

  let newWord;
  do {
    newWord = pool[Math.floor(Math.random() * pool.length)];
  } while (newWord === b.word);

  const before = text.slice(0, b.start);
  const after = text.slice(b.start + b.length);
  const newText = before + newWord + after;

  const diff = newWord.length - b.word.length;
  const newBlanks = blanks.map((blank, i) => {
    if (i === idx) return { ...blank, word: newWord, length: newWord.length };
    if (blank.start > b.start) return { ...blank, start: blank.start + diff };
    return blank;
  });

  return { text: newText, blanks: newBlanks };
}

// turns {text, blanks} into HTML, wrapping each blank in a clickable span
// locked blanks get an extra ".locked" class for styling (e.g. cursor: default)
function renderToHTML(text, blanks) {
  let html = "";
  let c = 0;
  blanks.forEach((b, i) => {
    html += text.slice(c, b.start);

    const isLocked = lockedChoices[b.category] !== undefined;

    let ccolor;
    if (isLocked) {
      ccolor = LOCKED_COLOR;
    } else {
      ccolor = categoryColor(b.category);
    }

    let blankClass;
    if (isLocked) {
      blankClass = "blank locked";
    } else {
      blankClass = "blank";
    }

    html += `<span class="${blankClass}" data-idx="${i}" style="background:${ccolor}22;color:${ccolor}">${b.word}</span>`;
    c = b.start + b.length;
  });
  html += text.slice(c);
  return html;
}

function renderStage() {
  document.getElementById("p").style.display = 'none';
  document.getElementById("monster").style.display = 'none';
  document.getElementById("npc").style.display = 'none';
  //document.getElementById("footer").textContent = bookRef[currentRef[stageIndex]];
  document.getElementById("cursor-text").textContent = bookRef[currentRef[stageIndex]];
  //refPassage.push(bookRef[currentRef[stageIndex]]);
  const g = document.getElementById("g");
  g.innerHTML = renderToHTML(currentText, currentBlanks);

}

function loadStage(index) {
  const template = narrative.level[index];
  console.log(bookRef[currentRef[stageIndex]]);
  const result = generateFromTemplate(template, narrative.words);
  currentText = result.text;
  currentBlanks = result.blanks;
  
  renderStage();
  
}

// one listener handles every blank
document.getElementById("g").addEventListener("click", (e) => {
  if (!e.target.classList.contains("blank")) return;
  const idx = parseInt(e.target.dataset.idx, 10);
  const result = rerollBlank(currentText, currentBlanks, idx);
  currentText = result.text;
  currentBlanks = result.blanks;
  renderStage();
});

document.getElementById("next").addEventListener("click", () => {

  // lock in any sticky categories showing on this stage, using whatever's
  // currently displayed. only happens once per category (first time seen).
  previousBlanks = currentBlanks;
  currentBlanks.forEach((b) => {
    if (
      STICKY_CATEGORIES.includes(b.category) &&
      lockedChoices[b.category] === undefined
    ) {
      lockedChoices[b.category] = b.word;
    }
  });

  currentSessionHistory.push(currentText);
  //console.log(currentSessionHistory);
  const nextIndex = gameStateManager(
    stageIndex,
    currentSessionHistory,
    currentBlanks
  );
  console.log("Stages:" + narrative.level.length);
  console.log("Last Index: " + stageIndex);
  console.log("Current Index: " + nextIndex);
  refPassage.push(bookRef[currentRef[stageIndex]]);
  stageIndex = nextIndex;

  
  if (stageIndex == narrative.level.length) {
    
    document.getElementById("g").classList.remove("unselect");
    document.getElementById("g").innerHTML = finalPoem(currentSessionHistory);
    document.getElementById("next").innerHTML = "reset";
    document.getElementById("p").style.display = 'inline';
    //document.getElementById("monster").innerHTML = JSON.stringify(generateMonster(1), null, 2);
    document.getElementById("m").style.paddingTop = "10px";
    document.getElementById("footer").textContent = refPassage; 
    document.getElementById("cursor-text").style.display =  'none';
    if(lockedChoices.monster !== undefined){
      document.getElementById("monster").textContent = generateMonster(3);
      document.getElementById("monster").style.display = 'inline';
    }
    if(lockedChoices.npc !== undefined){
      document.getElementById("npc").textContent = generateNPC(1);
      document.getElementById("npc").style.display = 'inline';
    }
   
    stageIndex++;
    return;
  }

  if (stageIndex >= narrative.level.length+1) {
    refresh();
  }

  loadStage(stageIndex);
  //console.log(previousBlanks)
});

// Any stage without one falls through to the default: currentIndex + 1.
//
// Each rule is a function (blanks, locked) => nextStageIndex
//   - blanks: the currentBlanks array for the stage just left
//   - locked: the lockedChoices object (persists across the run)
////////////// THIS IS THE GAME STATE MANAGER MFER
//////////// SUPER IMPORTANT
///// THIS IS WHAT UR LOOKING FOR IDIOT 

const STAGE_TRANSITIONS = {
   1: (blanks, locked) => {
    // let t = blanks[0].word;
    // console.log(t);
    // if (t !== "yes") {
    //   return 3;
    // } else {
    //   return 2;
    // }

    return 2;
  },

  2: (blanks, locked) => {
    return 3;
  },

  3: (blanks, locked) => {
    return 4
  },

  4: (blanks, locked) => {
    return 5;
  },

  5: (blanks, locked) => {
    return 6
  },

  6: (blanks, locked) => {
    return narrative.level.length;
  },

  7: (blanks, locked) => {
    return narrative.level.length;
  }

};

function gameStateManager(index, history, blanks) {
  const rule = STAGE_TRANSITIONS[index];
  if (rule) {
    return rule(blanks, lockedChoices);
  } else {
    return index + 1;
  }
}

function refresh() {
  // stageIndex = 0;
  // currentBlanks = [];
  // previousBlanks = [];
  // currentText = "";
  // currentSessionHistory = [];
  // document.getElementById("next").innerHTML = "proceed";
  // lockedChoices = {};
  // stageIndex = 0;
  // document.getElementById("g").classList.add("unselect");
  // document.getElementById("m").style.paddingTop = "0px";
  //console.log("refreshed");
  location.reload();
}

function finalPoem(session) {
  let s = "";
  session.forEach((stage, index) => {
    s += stage;
    if (index !== session.length - 1) {
      s += "<br /><br />";
    }
  });
  
 
  return s;
}

function magicUserBaby() {
  let w = lockedChoices.weapon;

  if(w == "sword" || w == "bow & arrow" || w == "flail" || w == "shield" || w == "glock") {
    return false;
  } else {
    return true;
  }
}

function generateMonster(level = 1) {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  
  const monster ={
    name: lockedChoices.monster,
    HD: level,
    Armor: pick(narrative.stats.armor),
    attack: pick(narrative.stats.monsterAttack),
    ability: pick(narrative.stats.abilities)
    }

    //const formattedText = "Name" + Object.entries(monster).map(([key, value]) => `${key}: ${value}`).join("<br>");
    const formattedText = monster.name + "\nHD: " + monster.HD + "\nArmor: as " + monster.Armor + "\nAttack: " + monster.attack +"\nAbility: " + monster.ability;

    return formattedText
}

function generateNPC(level = 1) {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  
  const npc ={
    name: lockedChoices.npc,
    HD: level,
    Armor: pick(narrative.stats.armor),
    Trait: pick(narrative.stats.trait),
    Motivation: pick(narrative.stats.motivation)
    }

    //const formattedText = "Name" + Object.entries(monster).map(([key, value]) => `${key}: ${value}`).join("<br>");
    const formattedText = npc.name + "\nHD: " + npc.HD + "\nArmor: as " + npc.Armor + "\nTrait: " + npc.Trait +"\nMotivation: " + npc.Motivation;

    return formattedText
}

const cursorText = document.getElementById('cursor-text');

const isDesktop = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if(isDesktop){
  document.addEventListener('mousemove', (e) => {
    // Offset by 15px right and 15px down from the pointer
    const x = e.clientX + 15;
    const y = e.clientY + 15;
    
    cursorText.style.transform = `translate(${x}px, ${y}px)`;
  });
}



