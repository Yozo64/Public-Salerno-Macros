// Author: Zalvvv
// Automated bot for harvesting Salerno's potato farm
// To initialize, start the script from the south-west corner of the field
// If interrupted, the script can be safely restarted from any point of the farm
// The bot compacts the potatoes automatically. For thatm it needs a lever on top of the furnace


// ==== CONFIGURATION ====
const xWest = -7820;
const xEast = -7623;
const zSouth = 6065;
const zNorth = 5969; 
// Compactor positions
const xFrontCompactor = -7628;
const zFrontCompactor = 6069;
const xChestCompactor = -7630;
const zChestCompactor = 6068;
const xFurnaceCompactor = -7630;
const zFurnaceCompactor = 6070;
// Harvest settings
const foodTypes = [
  "minecraft:baked_potatoes",
  "minecraft:cooked_beef",
  "minecraft:cooked_porkchop",
  "minecraft:apple",
  "minecraft:carrot",
  "minecraft:golden_carrot",
  "minecraft:bread",
];
const rowsPerCompact = 6; // How many rows before compacting, MUST BE EVEN
const harvestPitchTarget = 19;
const pitchSmoothingSteps = 5; //Ignore
// Tick delays
const lagTick = 6;


// ==== CONFIGURATION FINISHES ====
const p = Player.getPlayer();
const inv = Player.openInventory();
var linesSinceCompact = 0;
var row = Math.floor(p.getX());


// Walk to block center
function walkTo(x, z) {
  lookAtCenter(x, p.getY(), z);
  KeyBind.keyBind('key.forward', true);

  while (
    Math.abs(p.getX() - (x + 0.5)) > 0.2 ||
    Math.abs(p.getZ() - (z + 0.5)) > 0.2
  ) {
    if (
      Math.abs(p.getX() - (x + 0.5)) < 1 &&
      Math.abs(p.getZ() - (z + 0.5)) < 1
    ) {
      KeyBind.keyBind('key.sneak', true);
    }
    lookAtCenter(x, p.getY(), z);
    Client.waitTick();
  }

  KeyBind.keyBind('key.forward', false);
  KeyBind.keyBind('key.sneak', false);
  Client.waitTick(lagTick);
}

// Look at block center
function lookAtCenter(x, y, z) {
  p.lookAt(x + 0.5, y + 0.5, z + 0.5);
}


// Deposit and compact
function compact() {
  KeyBind.keyBind('key.sprint', true);
  // FOR SALERNO POTATO FARM ONLY, REMOVE IF NOT
  walkTo(xFrontCompactor, zSouth);
  //

  // Move to front of compactor
  KeyBind.keyBind('key.sprint', false);
  Client.waitTick(lagTick);
  walkTo(xFrontCompactor, zFrontCompactor);

  // Open chest
  lookAtCenter(xChestCompactor, p.getY(), zChestCompactor);
  Client.waitTick(lagTick);
  p.interact();
  Client.waitTick(lagTick);

  const chestInv = Player.openInventory();
  const slots = chestInv.getSlots('main', 'hotbar', 'offhand');

  // Deposit potatoes
  for (const slotIndex of slots) {
    const item = chestInv.getSlot(slotIndex).getItemId();
    if (
      item === 'minecraft:potato' ||
      item === 'minecraft:poisonous_potato'
    ) {
      chestInv.quick(slotIndex);
      Client.waitTick();
    }
  }

  chestInv.close();
  Client.waitTick(lagTick);

  // Activate furnace with clicking on a lever
  lookAtCenter(xFurnaceCompactor, p.getY() + 0.6, zFurnaceCompactor);
  Client.waitTick(lagTick);
  p.interact();
  Client.waitTick(lagTick);
  p.interact();
  Client.waitTick(lagTick);

  // Re-equip hoe just in case
  equipTool();

  // FOR SALERNO POTATO FARM ONLY, REMOVE IF NOT
  walkTo(xFrontCompactor, zSouth);
}

// Harvest one column northward
function harvestNorth() {
  inv.setSelectedHotbarSlotIndex(0); //Selects the hoe

  // Smooth pitch toward harvestPitchTarget
  let pitch = 90;
  while (Math.floor(pitch) > harvestPitchTarget) {
    pitch += (harvestPitchTarget - pitch) / pitchSmoothingSteps;
    p.lookAt(180, pitch);
    Client.waitTick();
    p.interact();
  }

  // Move forward while harvesting toward zNorth
  KeyBind.keyBind('key.forward', true);
  while (Math.trunc(p.getZ()) > zNorth) {
    p.lookAt(180, pitch);
    p.interact();
    Client.waitTick();
  }
  KeyBind.keyBind('key.forward', false);

  linesSinceCompact++;
  row++;
}

// Harvest one column southward
function harvestSouth() {
  inv.setSelectedHotbarSlotIndex(0);

  // Smooth pitch toward harvestPitchTarget
  let pitch = 90;
  while (Math.floor(pitch) > harvestPitchTarget) {
    pitch += (harvestPitchTarget - pitch) / pitchSmoothingSteps;
    p.lookAt(0, pitch);
    Client.waitTick();
    p.interact();
  }

  // Move forward while harvesting toward zSouth
  KeyBind.keyBind('key.forward', true);
  while (Math.trunc(p.getZ()) < zSouth) {
    p.lookAt(0, pitch);
    p.interact(); 
    Client.waitTick();
  }
  KeyBind.keyBind('key.forward', false);

  linesSinceCompact++;
  row++;
}

// Equip Fortune III hoe into hotbar slot 0
function equipTool() { // By Arthirob
    var foundTool = false;
    let i = 9;
    while ((i < 45)&&(!foundTool)){
        if (inv.getSlot(i).hasEnchantment("fortune")) {
            if (inv.getSlot(i).getEnchantment("Fortune").getLevel()==3) {
                inv.swapHotbar(i,0);
                foundTool=true;
            }
        }
        i++;
    }
    if (!foundTool) {
        throw("Have a fortune 3 tool in our inventory")
    }
}

function eat() { // By artirob, adapted for multiple foods
  // Search for the first available food
  let foodList = [];
  for (const type of foodTypes) {
    foodList = inv.findItem(type);
    if (foodList.length > 0) break;
  }

  // Exit if no food found
  if (foodList.length === 0) return;

  // Only eat if hunger is low
  if (p.getFoodLevel() < 19) {
    const hotbarSlot = 2;
    inv.swapHotbar(foodList[0], hotbarSlot);
    KeyBind.keyBind("key.use", true);
    inv.setSelectedHotbarSlotIndex(hotbarSlot);

    // Consume until near full
    do {
      Client.waitTick(10);
    } while (p.getFoodLevel() < 19);

    KeyBind.keyBind("key.use", false);
    inv.setSelectedHotbarSlotIndex(0);
  }
}


// ==== MAIN HARVEST FUNCTION ==== //
function harvestFarm() {
  const startTime = Date.now();
  
  Chat.toast("Starting Salerno's Potato bot", "By: Zalvvv :))");  
  equipTool();

  // Loop west -> east, alternating north/south
  while (row <= xEast) {
    walkTo(row, zSouth);
    harvestNorth();
    if (row > xEast) break;

    walkTo(row, zNorth);
    harvestSouth();

    if (linesSinceCompact >= rowsPerCompact) {
      eat();
      compact();
      linesSinceCompact = 0;
      if (row > xEast) break;
      KeyBind.keyBind('key.sprint', true);
      walkTo(row, zSouth);
      KeyBind.keyBind('key.sprint', false);
      Client.waitTick(lagTick);
      walkTo(row, zSouth);
    }
  }

  // Report & logout 
  const elapsed = Math.floor((Date.now() - startTime) / 1000);
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;

}

// Start the run
harvestFarm();
