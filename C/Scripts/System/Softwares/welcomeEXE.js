let debug = true;
var windowmanager = localStorage.getItem('windowmanager')

window.onload = function(){
    localStorage.setItem("totalsoft", 0)
    console.log("The total software is:",localStorage.getItem("totalsoft"));

    if(debug == true || localStorage.getItem('visited', false)){
        console.log("this is the first time using the os!")
        
        WellcomeExe();
        localStorage.setItem('visited', true);
    }
}

function WellcomeExe(){
    WindowExe('Welcome',600, 430, null ,false, false,`        
        <div class="WContent" style="padding-left:20px; padding-right:20px; overflow-y:auto; height:calc(100% - 38px); box-sizing:border-box;"> 
            <h1 style="margin:12px 0 8px 0;">Welcome to <span class="title-1">WEB</span> <span class="title-2">95</span></h1>
            <div class="Wsided-left"> 
                <div class="WNotes" style="margin-top: 10px; margin-right:10px; width:365px; height:160px"> 
                    <div><img src="./Styles/icons/bulb.svg" style="width: 50px"></div> 
                    <div style="padding-top:20px"> <b>Did you know...</b> <p id="welcomefact">Texto...</p> </div>      
                </div>
                <div style="margin-top: 10px; margin-right:10px; display:flex; flex-direction:column;">
                    <button class="button" style="padding:4px; width:130px; margin-bottom:8px" onclick=NewsEXE()> What's <span class="underline">N</span>ew </button>
                    <button class="button" style="padding:4px; width:130px; margin-bottom:8px" onclick=MycomputerEXE()> <span class="underline">M</span>y Computer </button>
                    <button class="button" style="padding:4px; width:130px; margin-bottom:8px" onclick=CmdEXE()> Ms-<span class="underline">D</span>os Prompt </button>
                    <button class="button" style="padding:4px; width:130px; margin-bottom:8px" onclick=RandomFact()> Next <span class="underline">T</span>ip </button>
                </div>
            </div>
            <div class="Wsided-left" style="margin-top:12px; border-top:1px solid #888; padding-top:8px;"> 
                <div style="display:flex; align-items: center;"> 
                    <label class="input" style="margin-right:8px; flex-shrink:0;">
                        <input type="checkbox">
                        <img class="Checkmark" src="./Styles/icons/checkmark-disabled.svg"></img>
                    </label>
                    <p style="margin:0;">Show this Welcome Screen next time you start Web95</p>
                </div>
            </div>    
        </div>`
    );
    RandomFact();
    //Recharge();
}

function RandomFact(){
    let generatedFact = "";
    let generatedNum = 0;

    let Facts = ['Fire burns','A cosmic ray wasn`t the problem on the glitch in the Mario 64 Speedrun', 'You contain atoms older than the Sun ',
        'Shoes go in the feet','When the Egipt piramids existed the Mamuts wheren`t extinct',  'Pangolins are the only mammal with scales ',
        'Did you know that Cleopatra took almost as long to build the pyramids as we have to build her?', 'Lightning can turn sand into glass ',
        'Did you know that the only parts of the body that continue to grow are the nose and ears?', 'A sincere act of kindness always inspires another.', 
        'Great power comes with a great Responsiblity', 'That`s all it is, a leap of faith', 'Giraffes give birth standing up',
        'Whatever adversity we face, whatever battle rages within us, we always have a choice and can always choose to do what is right.', 
        'Your decisions... Your accions... That`s what defines you', 'leftover pasta has extra health benefits', 'Mount Everest contains marine rocks, proving that the highest point on Earth was once at the bottom of the ocean',
        'Dreams save us. Dreams lift us up and transform us into something better. And on my soul, I swear that until my dream of a world where dignity, honor and justice are the reality we all share, I`ll never stop fighting.',
        'The creators of Barbie and hot wheels ere husband and wife', 'The name of the most famouse gay club in Lisbon is called Trumps'];

    function getRandomInt(min,max){
        const mincel = Math.ceil(min);
        const maxflor = Math.floor(max);
        return Math.floor(Math.random() * (maxflor - mincel) + mincel);
    }

    generatedNum = getRandomInt(0,Facts.length);

    generatedFact = Facts[generatedNum];

    //console.log(generatedNum)
    //console.log(generatedFact)

    document.getElementById("welcomefact").innerText = generatedFact;
}

//console.log(windowmanager)

function AddWindowManager(){
    if(windowmanager == null || windowmanager >= 0){
        const script = document.createElement('script');
        script.src = "./Scripts/WindowManager.js";

        document.getElementById("Process").appendChild(script);

        localStorage.setItem('windowmanager', 1);
    }
    else{
        localStorage.setItem('windowmanager', 0);
    }
}