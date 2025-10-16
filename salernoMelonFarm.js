// Author: Zalvvv, contact for any issues
// Automated bot for harvesting Salerno's melon farm
// To initialize, start the script from the south-west corner of the field
// If interrupted, the script can be restarted from any point of the farm to the East of a sapling row
// The bot compacts the melons automatically. For that it needs a lever on top of the furnace

//**Bring food and 2 silk touch axes**

// ========== CONFIGURATION ==========
const plotsPerCompact = 10; //It will compact every n rows  
const foodTypes = [
    "minecraft:baked_potatoes",
    "minecraft:cooked_beef",
    "minecraft:cooked_porkchop",
    "minecraft:apple",
    "minecraft:carrot",
    "minecraft:golden_carrot",
    "minecraft:bread",
];

// const xEast = 223; //-7654;
// const xWest = 200; //-7797;
// const zNorth = 147; //1564;
// const zSouth = 161; //1753;
// const xFrontCompactor = 212; //-7760;
// const zFrontCompactor = 167; //1765;
// const xChestCompactor = 212; //-7762;
// const zChestCompactor = 168; //1764;
// const xFurnaceCompactor = 214; //-7759;
// const zFurnaceCompactor = 168; //1764;

const xEast = -7600;
const xWest = -7797;
const zNorth = 1564;
const zSouth = 1753;
const xFrontCompactor = -7727;
const zFrontCompactor = 1756;
const xChestCompactor = -7726;
const zChestCompactor = 1758;
const xFurnaceCompactor = -7728;
const zFurnaceCompactor = 1758;


// ========== CONFIGURATION FINISHES ==========

const inv = Player.openInventory()
var x;
const p = Player.getPlayer();
const steps = 15;
const coeff = makeArray(steps);
const sleepTime = 5;

function disableCtb() {
    Chat.say("/ctb");
    Client.waitTick(10);

    var textis = Chat.getHistory().getRecvLine(0).getText().getString();

    while (!textis.includes("Bypass mode has been disabled.")) {
        Client.waitTick(20); //To avoid being kicked out
        Chat.say("/ctb");
        Client.waitTick(10);
        textis = Chat.getHistory().getRecvLine(0).getText().getString();
    }

}

//LOOK SMOOTH BY ARTHIROB
function binomial(n, k) {
    if ((typeof n !== 'number') || (typeof k !== 'number'))
        return false;
    var coeff = 1;
    for (var x = n - k + 1; x <= n; x++) coeff *= x;
    for (x = 1; x <= k; x++) coeff /= x;
    return coeff;
}

function makeArray(size) {
    var coefficient = Array(size);
    for (let i = 0; i < size; i++) {
        coefficient[i] = binomial(size - 1, i) / (2 ** (size - 1));
    }
    return coefficient
}


function softLook(yawGoal, pitchGoal) {
    currentYaw = p.getYaw();
    difYaw = yawGoal - currentYaw;
    if (difYaw > 180) {
        difYaw -= 360;
    }
    if (difYaw < -180) {
        difYaw += 360;
    }
    currentPitch = p.getPitch();
    difPitch = pitchGoal - currentPitch;
    for (let i = 0; i < steps; i++) {
        currentYaw += difYaw * coeff[i];
        currentPitch += difPitch * coeff[i];
        p.lookAt(currentYaw, currentPitch);
        Time.sleep(sleepTime);
    }
}

function smoothBlockLook(x, y, z) {
    deltaX = x - p.getX();
    deltaY = y - (p.getY() + 1.62); //Add the height of the eyes
    deltaZ = z - p.getZ();
    distance = Math.sqrt(deltaZ * deltaZ + deltaX * deltaX);
    pitch = -180 * Math.atan2(deltaY, distance) / Math.PI;
    yaw = -180 * Math.atan2(deltaX, deltaZ) / Math.PI;
    softLook(yaw, pitch);
}

function lookAtCenter(x, y, z) {
    smoothBlockLook(x + 0.5, y + 0.5, z + 0.5)
}

function lookAtCenterNotSmooth(x, y, z) {
    Player.getPlayer().lookAt(x + 0.5, y, z + 0.5);
}

function walkTo(x, z) {
    lookAtCenter(x, Player.getPlayer().getY(), z);
    //KeyBind.keyBind("key.sprint", true);
    KeyBind.keyBind("key.forward", true);
    while (
        Math.abs(Player.getPlayer().getX() - (x + 0.5)) > 0.1 ||
        Math.abs(Player.getPlayer().getZ() - (z + 0.5)) > 0.1
    ) {
        lookAtCenterNotSmooth(x, Player.getPlayer().getY(), z);
        Client.waitTick();
    }
    KeyBind.keyBind("key.forward", false);
    KeyBind.keyBind("key.sprint", false);
}

function eatIfHungry() {
    if (Player.getPlayer().getFoodLevel() < 19) {
        const inv = Player.openInventory();
        let foundFood = null;

        // Find the first available food in the priority list
        for (const food of foodTypes) {
            const foodList = inv.findItem(food);
            if (foodList.length > 0) {
                foundFood = foodList[0];
                break;
            }
        }

        if (foundFood !== null) {
            inv.swapHotbar(foundFood, 2);
            inv.setSelectedHotbarSlotIndex(2);
            KeyBind.keyBind("key.use", true);
            do {
                Client.waitTick(10);
            } while (Player.getPlayer().getFoodLevel() < 19)
            KeyBind.keyBind("key.use", false);
            inv.setSelectedHotbarSlotIndex(0);
        }
    }
}

function toolCheck() { // Check if your tool can be used, and if not, switch it. By Arthirob
    if ((inv.getSlot(36).getMaxDamage() - inv.getSlot(36).getDamage()) < 20) {
        toolSwitch();
    }
}

function toolSwitch() { // Function to equip a tool with the silk touch enchant. By Arthirob
    const toolList = inv.findItem("minecraft:diamond_axe")
    var usableSlot = 0;
    lowestToolDamage = 10000;
    for (i = 0; i < toolList.length; i++) { // This needs to be correct as well, it's not really efficient to check all tools
        currentToolDamage = inv.getSlot(toolList[i]).getMaxDamage() - inv.getSlot(toolList[i]).getDamage();
        if (currentToolDamage >= 20) { // The tool has health remaining
            if (currentToolDamage < lowestToolDamage) {
                usableSlot = toolList[i];
                lowestToolDamage = currentToolDamage;
            }
        }
    }
    if (usableSlot == 0) {
        throw ("No more tools to use")
    }
    inv.swapHotbar(usableSlot, 0);
    inv.setSelectedHotbarSlotIndex(0);
}

function moveStickToHotbar() {
    const stickList = inv.findItem("minecraft:stick");
    let usableSlot = stickList[0];
    inv.swapHotbar(usableSlot, 1);
}

// ========== HARVEST LOGIC ==========

function harvestNorth(x) {
    lookAtCenter(x, Player.getPlayer().getY() - 0.5, Player.getPlayer().getZ() - 3.8);
    let cPitch = p.getPitch();
    p.lookAt(180, cPitch);


    while (Player.getPlayer().getZ() > zNorth + 0.5) {
        toolCheck();
        Client.waitTick();
        eatIfHungry();
        Client.waitTick();
        KeyBind.keyBind("key.attack", true);
        KeyBind.keyBind("key.sprint", true);
        KeyBind.keyBind("key.forward", true);

        // lookAtCenterNotSmooth(x, Player.getPlayer().getY(), Player.getPlayer().getZ() - 3.8);
        Client.waitTick();
    }
    KeyBind.keyBind("key.forward", false);
    KeyBind.keyBind("key.sprint", false);
    //KeyBind.keyBind("key.attack", false); desactivated to allow moving to the next row
}

function harvestSouth(x) {
    Player.getPlayer().lookAt(x + 0.5, Player.getPlayer().getY(), zNorth + 1);
    Client.waitTick(3);
    Player.getPlayer().lookAt(x + 0.5, Player.getPlayer().getY(), zNorth + 2);
    Client.waitTick(3);
    lookAtCenter(x, Player.getPlayer().getY() - 0.5, Player.getPlayer().getZ() + 2.8);

    let cPitch = p.getPitch();
    p.lookAt(0, cPitch);

    while (Player.getPlayer().getZ() < zSouth + 1 - 0.5) {
        toolCheck();
        Client.waitTick();
        eatIfHungry();
        Client.waitTick();
        KeyBind.keyBind("key.attack", true);
        KeyBind.keyBind("key.sprint", true);
        KeyBind.keyBind("key.forward", true);
        // lookAtCenterNotSmooth(x, Player.getPlayer().getY(), Player.getPlayer().getZ() + 2.8);
        Client.waitTick();
    }
    KeyBind.keyBind("key.forward", false);
    KeyBind.keyBind("key.sprint", false);
    KeyBind.keyBind("key.attack", false);
}

// ========== COMPACTING LOGIC ==========

function compact() {
    KeyBind.keyBind('key.sprint', true);
    // walkTo(-7764, 1759);
    // walkTo(-7764, 1766);

    walkTo(xFrontCompactor, zFrontCompactor);
    Client.waitTick();
    KeyBind.keyBind('key.sneak', true);
    Client.waitTick();
    walkTo(xFrontCompactor, zFrontCompactor); //just in case
    Client.waitTick();
    KeyBind.keyBind('key.sneak', false);
    Client.waitTick();
    lookAtCenter(xChestCompactor, Player.getPlayer().getY(), zChestCompactor);
    Client.waitTick(6);
    Player.getPlayer().interact();
    Client.waitTick(6);

    const inv = Player.openInventory();
    const slots = inv.getSlots('main', 'hotbar', 'offhand');
    for (const slot of slots) {
        const item = inv.getSlot(slot).getItemId();
        if (item === "minecraft:melon") {
            inv.quick(slot);
            Client.waitTick();
        }
    }
    Player.openInventory().close();
    Client.waitTick(6);

    lookAtCenter(xFurnaceCompactor, Player.getPlayer().getY(), zFurnaceCompactor);
    Client.waitTick(6);
    inv.setSelectedHotbarSlotIndex(1);
    Client.waitTick(6);
    KeyBind.keyBind('key.attack', true);
    Client.waitTick();
    KeyBind.keyBind('key.attack', false);
    Client.waitTick(6);
    KeyBind.keyBind('key.sprint', false);
    Client.waitTick();
    inv.setSelectedHotbarSlotIndex(0);

    // KeyBind.keyBind('key.sprint', true);
}


// ========== MAIN FARM LOGIC ==========

// Start at (xWest, zSouth+1)
function runFarm() {
    const startTime = Date.now();
    x = Math.floor(Player.getPlayer().getX());

    if (((x + 7660 - 1) % 9 != 0) && ((x + 7660 + 4) % 9 != 0)) {
        throw ("You cannot start here, start it to the East of a sapling row");
    }
    //disableCtb(); //To avoid accidentaly breaking stuff ---------------------------------------------------------
    toolSwitch();
    moveStickToHotbar();
    let plots = 0;
    let directionNorth = true;
    for (x = Math.floor(Player.getPlayer().getX()); x <= xEast; x += 1) {

        if ((x + 7660) % 9 === 0) {
            x += 1; //Skips one extra row because of the water
            Chat.log("Skipping water");
        }


        if (directionNorth && Player.getPlayer().getZ() >= zSouth + 2) {
            KeyBind.keyBind('key.sneak', false);
            walkTo(x, zSouth + 1);
        }

        // Go to starting Z of the row
        if (directionNorth) {
            Client.waitTick();
            KeyBind.keyBind('key.sneak', true);
            Client.waitTick();
            walkTo(x, zSouth + 1);
            Client.waitTick();
            KeyBind.keyBind('key.sneak', false);
            Client.waitTick();
            harvestNorth(x);
        } else {
            // KeyBind.keyBind('key.sprint', true); //Avoids breaking the dirt
            Client.waitTick();
            KeyBind.keyBind('key.sneak', true);
            Client.waitTick();
            walkTo(x, zNorth);
            Client.waitTick();
            KeyBind.keyBind('key.sneak', false);
            Client.waitTick();
            harvestSouth(x);
            x += 2 //Skips 3 rows, the loop will do the remaining x += 1
        }
        eatIfHungry();
        directionNorth = !directionNorth;
        plots++;
        if (plots === plotsPerCompact) {
            compact();
            plots = 0;
        }
    }

    compact();

    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const mins = Math.floor(elapsed / 60);
    const secs = elapsed % 60;
    Chat.say(`/g Salerno Bot: Melon farm finished in ${mins}m ${secs}s, it will be ready to harvest again in 16 hours`);
    Chat.say('/logout');
}


// ========== SCRIPT START ==========

Chat.toast("Salernian melon bot", "By Zalvvv :))");

runFarm();








