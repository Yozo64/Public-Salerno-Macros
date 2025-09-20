/*Script to harvest a tree farm, and replant. This version has lots of chat prompt for an easier debbuging, it'll ruin your chat history
V1.7 by arthirob, 14/10/2024 (Modified to work on Salerno Tree Farm)
Conditions for the farm as as follow
A compactor a placed in the north wall, with a lever on the furnace
An odd number of row
All tree with the same distance, all rows with the same distance. The distance to the first tree is the same as the distance to the other tree
Things to improve
*/
// Variable and constant declaration


//Configuration
const fastMode = true; //Switch to true for faster harvest. Will consume more shears
const foodType = "minecraft:apple"; // Change the food to be whatever you prefer to use !
const woodType = "oak"
const toDump = [`minecraft:${woodType}_log`,`minecraft:stripped_${woodType}_log`,`minecraft:${woodType}_leaves`,`minecraft:stick`,`minecraft:netherite_hoe`];
const lagTick = 8; //Lag safeguard. Reduce to 4 or less with good connection
 
//Farm borders and properties
 
const lodestoneX = -8940;
const lodeStoneZ = 942;
const xEast = -8808 ; //Eastern row
const xWest = -8934 ; // Western row
const zNorth = 942; // North limit
const zSouth = 1042; // South limit
const firstLevel = 80; //First level of the farm
const farmNumberLevel = 5; //Number of farm level
const rowSpace = 5; //Space between rows
const treeSpace = 5; //Space between trees in a row
const firstTreeDist = 5;//The distance between the first tree and the edge of the farm
const levelSpace = 9; //Space between two levels

const runningPause = 14;// The amount of time you stop when bumping leaves
const dumpSpot = 992;
const shearsNeeded = 6; //The amount of shears you have in hand
const saplingStack = Math.floor(((xEast-xWest)/rowSpace)*((zSouth-zNorth)/treeSpace)/64)+2; //How many stack of sapling you need to run a level
const damageTreshhold=10; //The damage at which you want to stop using your tool
const shearDamageTreshold= 5;
var breakTime;
var saplingItems;
var saplingSlot;
 
//Information to send the message in a discord relay
const discordGroup = 'Thanatos-bot';
const farmName = "24 hour fitness"
const regrowTime = 24;

//JS Macro stuff, no touching
const p = Player.getPlayer() ;
const im = Player.getInteractionManager();
var inv = Player.openInventory();
 
//Variable of the script, no touching as well
var currentRow; //Current row, in Z cords
var currentX; //X at the start of the script
var currentZ; //Z at the start of the script
var currentY; //Y at the start of the script
var nextLog;
var dir; // 1 for north, 0 for south or -1 for facing east
var prevZ ;
var stuck ; //Check if you are stuck in a tree
var toolList ; //The list of tools that could be used
var lowestToolDamage ; //The lowest health of the tool used
var currentToolDamage ; // The health of the tool when looping the inv
var underLog ; //Boolean to check if you are under the logs
var boolFarmFinished = false;
const startTime = Date.now();
var plantedSapling = 0;
function equipFood() {
    const foodList = inv.findItem(foodType);
    if (foodList.length==0) {
        Chat.log("You are out of food")
        throw("Out of food")
    }
    inv.swapHotbar(foodList[0],2);
}
function eat() {
    Chat.log("Starting function eat")
    if (p.getFoodLevel()<16) {
        if (inv.getSlot(38).getItemId()!=foodType) {
            equipFood();
        }
        inv.setSelectedHotbarSlotIndex(2);
        KeyBind.keyBind("key.use", true);
        do {
            Client.waitTick(lagTick);
        } while (p.getFoodLevel()<16)
        inv.setSelectedHotbarSlotIndex(0);
        KeyBind.keyBind("key.use", false);
    }
}
function placeFill(i) { //Autofill the i slot
    Chat.log("Starting function placefill")
    item = inv.getSlot(36+i).getItemID();
    inv.setSelectedHotbarSlotIndex(i);
    Client.waitTick(2);
    p.interact();
    Client.waitTick(2);
    if (inv.getSlot(36+i).getCount()==0) { //i slot empty
        list = inv.findItem(item);
        Chat.log(list.length);
        if (list.length==0) {
            KeyBind.keyBind("key.back", false);
            KeyBind.keyBind("key.left", false);
            KeyBind.keyBind("key.forward", true);
            Client.waitTick(3);
            KeyBind.keyBind("key.forward", false);
            KeyBind.keyBind("key.sneak", false);
            Chat.log("Out of materials")
            throw("No more mats")
        }
        inv.swapHotbar(list[0],i);
        Client.waitTick();
    }
}
function lookAtCenter(x, z) {// Look at the center of a block
    p.lookAt(x+0.5,p.getY()+1.5, z+0.5);
}
function walkTo(x, z) { // Walk to the center of a block
    Chat.log("Starting function walkTO")
    lookAtCenter(x,z);
    KeyBind.keyBind("key.forward", true);
    while ((Math.abs(p.getX() - x - 0.5) > 0.2 || Math.abs(p.getZ() - z - 0.5 ) > 0.2)){
        //Chat.log("Inthe while")
        lookAtCenter(x,z);//Correct the trajectory if needed
        Time.sleep(10);
    }
    KeyBind.keyBind("key.forward", false);
    Client.waitTick(3);
 
}
function disableCtb() {
    Chat.say("/ctb");
    Client.waitTick(lagTick);
    var textis = Chat.getHistory().getRecvLine(0).getText().getString();
    if (Chat.getHistory().getRecvLine(0).getText().getString() == "Bypass mode has been enabled. You will be able to break reinforced blocks if you are on the group.") { // You hav ctb activating
        Chat.say("/ctb");
    }
}
function toolCheck() { // Check if your tool can be used, and if not, switch it
    Chat.log("Starting function toolcheck")
    if ((inv.getSlot(36).getMaxDamage()-inv.getSlot(36).getDamage())<damageTreshhold) {
        toolSwitch();
    }
}
function toolSwitch(){ //Function to switch to the lowest durability axe still usable
    Chat.log("Starting function toolswitch")
    toolList = inv.findItem("minecraft:diamond_axe")  
    var usableSlot = 0;
    lowestToolDamage = 10000 ;
    for (i=0;i<toolList.length;i++) { // This needs to be correct as well, it's not really efficient to check all tools
        currentToolDamage = inv.getSlot(toolList[i]).getMaxDamage()-inv.getSlot(toolList[i]).getDamage() 
        if (currentToolDamage>=damageTreshhold) { // The tool has health remaining
            if (currentToolDamage<lowestToolDamage) {
                usableSlot = toolList[i];
                lowestToolDamage = currentToolDamage;
            }
 
        } 
    }
    if (usableSlot==0) {
        Chat.log("You are out of tools")
        throw("No more tools to use")
    }
    inv.swapHotbar(usableSlot,0);
    var effBonus = 0; //Bonus given by efficiency
    const axe = inv.getSlot(36);
    const enchantHelper = axe.getEnchantment("Efficiency");
    if (enchantHelper != null) {
        effBonus = (enchantHelper.getLevel())**2+1;
    }
    var damage = (8+effBonus)/60 // See breaking calculation for details, assuming diamond axe
    breakTime = Math.ceil(1/damage)+6 // Needs correction I guess...;
}
function dumpWood() //Throw the wood and broken shears in the water
{
    Chat.log("Starting function dumpWood")
    //Clear the leaves
    p.lookAt(-160,40)
    KeyBind.keyBind("key.attack", true);
    Client.waitTick(30);
    KeyBind.keyBind("key.attack", false);
    let saplingCount = 0; // Keep some saplings
    for (let i = 9; i < 45 ; i++)    {
        if (toDump.includes(inv.getSlot(i).getItemID())) {
            if (inv.getSlot(i).getItemID()=="minecraft:netherite_hoe") {
              if ((inv.getSlot(i).getMaxDamage()-inv.getSlot(i).getDamage())<shearDamageTreshold) {
                inv.dropSlot(i,true)
              }
            } else {
              inv.dropSlot(i,true)
            }
        }
    }
    Client.waitTick();
 
}
function reachLog(z) { // Break the leaves to reach the log. return true is a tree is here, false otherwise
    Chat.log("Starting function reachLog with z value "+z);
    lookAtCenter(currentRow,z);
    KeyBind.keyBind("key.attack", true);
    KeyBind.keyBind("key.forward", true);
    if (fastMode==true) {
        inv.setSelectedHotbarSlotIndex(3);
        KeyBind.keyBind("key.sprint", true);
        Client.waitTick();
        KeyBind.keyBind("key.sprint", false);
    } else {
        inv.setSelectedHotbarSlotIndex(2); // Select slot 3, not the tool, not the saplings
    }   
    while (Math.abs(p.getZ()-z-dir)>0.350){
        prevZ = p.getZ();
        Client.waitTick();
        if (Math.abs((p.getZ()-prevZ))<0.1) { // This allows to wait if you bump into leaves, to prevent lag
            KeyBind.keyBind("key.forward", false);
            KeyBind.keyBind("key.sprint", true);
            Client.waitTick(); //running pause
            KeyBind.keyBind("key.forward", true);
            Client.waitTick(); //lagtick
        }
    }
    Client.waitTick();
    KeyBind.keyBind("key.forward", false);
    KeyBind.keyBind("key.attack", false);
    if (Math.abs(p.getZ()-z-dir)>0.3){
        return true
    } else {
        return false
    }
}
function shearsSwitch() { //Take a usable shear 
    Chat.log("Starting function shearSwitch")
    var shearList = inv.findItem("minecraft:netherite_hoe");
    foundShear = false ;
    for (shear of shearList) {
        if ((inv.getSlot(shear).getMaxDamage()-inv.getSlot(shear).getDamage())>shearDamageTreshold) {
            if (!foundShear) {
                foundShear = true;
                inv.swapHotbar(shear,3);//Take a new one
            }
        }
    }
    if (!foundShear) {
        //throw("Out of shears")
    }
  }
 
 
function sortLeaves() { //Check if you cut leaves at some point. If yes, there's no more logs to cut
    Chat.log("Starting function sort leaves")
    originalDamage = inv.getSlot(39).getDamage()
    leafTry = 0;
    while ((originalDamage==inv.getSlot(39).getDamage())&&(leafTry<3)){
        inv.setSelectedHotbarSlotIndex(3);
        Client.waitTick(lagTick);
        im.attack();
        Client.waitTick(lagTick);
        inv.setSelectedHotbarSlotIndex(0);
        KeyBind.keyBind("key.attack",true);
        Client.waitTick(breakTime);
        KeyBind.keyBind("key.attack",false);
        Client.waitTick();
        leafTry++;
        if ((inv.getSlot(39).getMaxDamage()-inv.getSlot(39).getDamage())<shearDamageTreshold) { //The shears are almost broken
            shearsSwitch();
        }
    }
}
function notUnderLog(coord,axisX) {//Return true if you are not under the log
    if (axisX) {
        return (Math.floor(p.getX())!=coord)
    } else {
        return (Math.floor(p.getZ())!=coord)
    }
}
function harvestLog(coord,axisX){ // When in front of a tree,cut 2 logs, walk forward and cut upward. If axisX is true, run along the x axis
    Chat.log("Starting function harvest log")
    if (axisX) {
        p.lookAt(90+6,35) // If a tree isn't grown, the +6 avoid the glass pane
    } else {
        p.lookAt(dir*180+6,35) // If a tree isn't grown, the +6 avoid the glass pane
    }
    // Select slot 1 the tool   
    inv.setSelectedHotbarSlotIndex(0);
    KeyBind.keyBind("key.attack", true);
    Client.waitTick(breakTime*2); // Break the 2 bottom logs
    KeyBind.keyBind("key.attack", false);
    KeyBind.keyBind("key.forward", true);
    if (axisX) {
        p.lookAt(90,35) // If a tree isn't grown, the +6 avoid the glass pane
    } else {
        p.lookAt(dir*180,35) // If a tree isn't grown, the +6 avoid the glass pane
    }
    stuck = 0;
    while (notUnderLog(coord,axisX)){ // Reach under the remaining logs
        Client.waitTick();
        stuck+=1;
        if (stuck > 30) { // If you are stuck
            stuck = 0;
            KeyBind.keyBind("key.attack", true);
            Client.waitTick(breakTime); // Break the remaining log
            KeyBind.keyBind("key.attack", false);
        }
    }
    KeyBind.keyBind("key.forward", false);
    p.lookAt(dir*180,-90);
    KeyBind.keyBind("key.attack",true);
    Client.waitTick(breakTime*4);
    KeyBind.keyBind("key.attack",false);
    //sortLeaves();
    p.lookAt(dir*180,90);
    Client.waitTick(6);
    placeFill(1);
    plantedSapling+=1;
    if ((inv.getSlot(36).getMaxDamage()-inv.getSlot(36).getDamage())<damageTreshhold) {
        toolCheck();
    }
}
function lineFinished() { // Return true if a line is finished, false otherwise
    if (dir==1) {
        return (nextLog == (zNorth+firstTreeDist))
    } else {
        return (nextLog == (zSouth-firstTreeDist))
    }
}
function farmFinished() { //Return true if the farm is finished, false otherwise
    if (p.getZ()==(firstLevel+(farmNumberLevel-1)*levelSpace)) {
        if (boolFarmFinished) {
            return true
        } else {
            boolFarmFinished = true
            return false
        }
    } else {
        return false
    }
}
function farmLine(){ // Farm a line in a specified direction
    currentZ = Math.floor(p.getZ());
    if ((currentZ==zNorth)||(currentZ==zSouth)) { //Check if you are on the edge of the farm or not
        nextLog = currentZ+firstTreeDist*(1-2*dir);
        Chat.log("First line "+nextLog)
    } else {
        nextLog = currentZ+treeSpace*(1-2*dir);
    }
    var treeBool;
    while (!lineFinished()) {
        treeBool = reachLog(nextLog); //Reach the next log
        if (treeBool) { //Only harvest when the tree is grown
            Client.waitTick(lagTick); // To prevent lag
            harvestLog(nextLog,false);//Harvest the log
        } else { //If there is no tree, try to plant a sapling
            p.lookAt(currentRow+0.5,p.getY(),nextLog+0.5);
            placeFill(1);
        }
        if (nextLog == dumpSpot) {
            dumpWood();
        }
        nextLog = nextLog + treeSpace*(1-2*dir);
    }
    reachLog(nextLog);
    harvestLog(nextLog,false);
    KeyBind.keyBind("key.attack",true);
    walkTo(currentRow,zNorth*dir+(1-dir)*zSouth);//If there is no grown tree, allow you to walk precisely there
    KeyBind.keyBind("key.attack",false);
    eat();
}
function farmLevel(currentX,currentZ) { // Farm your current level
    Chat.log("Starting function farmlevel")
    //If you are on a lodestone, start the first row 
    currentRow = currentX;
    while (currentRow <= xEast) {
        farmLine();
        currentRow+=rowSpace;
        if (currentRow<=xEast) {
            walkTo(currentRow,zSouth*(1-dir)+zNorth*dir);
        }
        dir=(dir+1)%2
      }
    Chat.log("Level finished !")
}
function refillSapling(){
    Chat.log("Refilling saplings");
    Client.waitTick(10); //Wait a long time, to make sure you are in the lodestone and not moving
    p.lookAt(lodestoneX+0.5,p.getY()+0.5,zNorth+1);
    Client.waitTick(lagTick);
    const InvSlots = inv.getSlots('main', 'hotbar', 'offhand');
    let saplingCount = 0;
    let shearsCount = 0;
    for (const slot of InvSlots) {
            if (inv.getSlot(slot).getItemID() == `minecraft:${woodType}_sapling`) {
                saplingCount+=inv.getSlot(slot).getCount();
            }
            if (inv.getSlot(slot).getItemID() == `minecraft:netherite_hoe`) {
                shearsCount++;
            }
    }
    var neededStack = Math.floor(saplingStack-saplingCount/64);
    Client.waitTick();
    p.interact();
    Client.waitTick(lagTick);
    inv = Player.openInventory();
    Client.waitTick(lagTick);
    for (slot=0;slot<54;slot++) {
        if (inv.getSlot(slot).getItemID() == `minecraft:${woodType}_sapling`) {
            if (neededStack>0) {
                inv.quick(slot);
                neededStack--;
                Client.waitTick();
            }
        }
        if (inv.getSlot(slot).getItemID() == `minecraft:netherite_hoe`) {
            if (shearsCount<shearsNeeded) {
                inv.quick(slot);
                shearsCount++;
                Client.waitTick();
            }
        }
    }
    Player.openInventory().close();    
    Client.waitTick(lagTick);
    inv = Player.openInventory();
}

function saplingSwitch(){
    // --- Prepare the hotbar: find saplings safely ---
    saplingItems = inv.findItem(`minecraft:${woodType}_sapling`);
    if (!saplingItems || saplingItems.length === 0) {
        Chat.log(`No ${woodType}_sapling found in inventory! Aborting.`);
        return;
    }
    // If findItem returns slot indices:
    saplingSlot = saplingItems[0];
    // If instead it returns objects with a .slot property, use:
    // const saplingSlot = saplingItems[0].slot;

    inv.swapHotbar(saplingSlot, 1);

}
function farmMain(currentX,currentZ) { //Farm all the levels
    Chat.log("Starting main function")
    currentY = Math.floor(p.getY());
    while (!farmFinished()) {
        currentX = Math.floor(p.getX());
        currentY = Math.floor(p.getY());
        currentZ = Math.floor(p.getZ());
        Chat.log("Starting level "+currentY);
        farmLevel(currentX,currentZ);
        walkTo(lodestoneX,lodeStoneZ);
        p.lookAt(5,90);
        Client.waitTick(3);
        p.interact();
        refillSapling();
        dir = 0;
        walkTo(xWest,zNorth)
      }
    const farmTime = Math.floor((Date.now()-startTime)/1000);
    Chat.log("Farm is finished to harvest. Choped "+plantedSapling+" trees in "+(Math.floor(farmTime/60))+" minutes and "+(farmTime%60)+" seconds. Now logging out")
    Chat.say("/logout")    
}

function start() {
    Chat.log("Starting function start");
    const currentX = Math.floor(p.getX());
    const currentZ = Math.floor(p.getZ());

    // Check if player is inside the farm bounds
    if (xWest <= currentX && currentX <= xEast && zNorth <= currentZ && currentZ <= zSouth) {
        // Correct the yaw if at the ends of a row
        if (currentZ === zNorth) {
            p.lookAt(0, 0);
        } else if (currentZ === zSouth) {
            p.lookAt(180, 0);
        }

        // Ensure we're starting on a valid row
        if ((currentX - xWest) % rowSpace === 0) {
            // Ensure we're at a valid tree spot or row end
            const offsetInRow = (currentZ - zNorth) % treeSpace;
            if (offsetInRow === (firstTreeDist % treeSpace) || currentZ === zNorth || currentZ === zSouth) {
                // Determine direction (0 = east, 1 = west)
                dir = (Math.floor((p.getYaw() + 450) / 180)) % 2;

                // --- Prepare the hotbar: find saplings safely ---
                const saplingItems = inv.findItem(`minecraft:${woodType}_sapling`);
                if (!saplingItems || saplingItems.length === 0) {
                    Chat.log(`No ${woodType}_sapling found in inventory! Aborting.`);
                    return;
                }
                // If findItem returns slot indices:
                const saplingSlot = saplingItems[0];
                // If instead it returns objects with a .slot property, use:
                // const saplingSlot = saplingItems[0].slot;

                inv.swapHotbar(saplingSlot, 1);

                // Switch to tools and disable unwanted features
                toolSwitch();
                shearsSwitch();
                saplingSwitch();
                disableCtb();
                equipFood();

                // Begin the main farming routine
                farmMain(currentX, currentZ, dir);
            } else {
                Chat.log("Not at a valid tree spot or at the row end. Please reposition.");
            }
        } else {
            Chat.log("Please start on a row (aligned with rowSpace).");
        }
    } else {
        Chat.log("You are not within the farm boundaries. Cannot proceed.");
    }
}

 
 
start();