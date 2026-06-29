// ==============================
// COMPUTER LAB INVENTORY SYSTEM
// ==============================

const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbz59q4n1vl01Uakeu4LdGndT7rZiHTR0ro-34DGSniTJZbUBXv6lBxqbzVwHh3f257CFA/exec";

let inventory = [];

let transactionHistory = [];

let borrowedItems = 0;

let currentEditID = null;

// ==============================
// LOAD TRANSACTIONS
// ==============================

async function loadTransactions(){

    try{

        const response = await fetch(
            WEB_APP_URL + "?action=getTransactions"
        );

        transactionHistory = await response.json();

        renderTransactionHistory();

        updateDashboard();

    }

    catch(error){

        console.error(error);

    }

}

// ==============================
// LOAD INVENTORY
// ==============================

async function loadInventory() {

    try {

        const response = await fetch(
            WEB_APP_URL + "?action=getInventory"
        );

        inventory = await response.json();

        let highestID = 0;

        inventory.forEach(function(item){

            const number = parseInt(item.id.replace("EQ",""));

            if(number > highestID){

                highestID = number;

            }

        });

        equipmentCounter = highestID + 1;

        renderInventory();

        updateDashboard();

        updateDropdowns();

        loadTransactions();

    } catch (error) {

        console.error(error);

        showMessage("Unable to load inventory.", "error");

    }

}

// ==============================
// ADD EQUIPMENT
// ==============================

document.getElementById("addEquipmentBtn").addEventListener("click", function(){

    const equipmentName = document.getElementById("equipmentName").value.trim();

    const category = document.getElementById("category").value;

    const quantity = parseInt(document.getElementById("initialQuantity").value);

    const condition = document.getElementById("condition").value;

    if(
        equipmentName === "" ||
        category === "" ||
        condition === "" ||
        isNaN(quantity) ||
        quantity <= 0
    ){

        alert("Please complete all fields.");

        return;

    }

    // Check duplicate equipment

    const existing = inventory.find(function(item){

        return item.name.toLowerCase() === equipmentName.toLowerCase();

    });

    if(existing){

        alert("Equipment already exists.\nPlease use Restock Equipment.");

        return;

    }

    const equipment = {

        id: "EQ" + String(equipmentCounter).padStart(3,"0"),

        name: equipmentName,

        category: category,

        quantity: quantity,

        condition: condition

    };

    inventory.push(equipment);

    fetch(WEB_APP_URL, {
        method: "POST",
        redirect: "follow",
        headers: {
            "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify({
            action: "addEquipment",
            id: equipment.id,
            name: equipment.name,
            category: equipment.category,
            condition: equipment.condition,
            quantity: equipment.quantity
        })
    })
    .catch(error => console.error(error));

    clearAddEquipmentForm();
    loadInventory();

});

// ==============================
// EDIT EQUIPMENT
// ==============================

function editEquipment(id){

    const item = inventory.find(function(equipment){

        return equipment.id === id;

    });

    if(!item){

        return;

    }

    currentEditID = id;

    document.getElementById("editEquipmentName").value =
    item.name;

    document.getElementById("editCategory").value =
    item.category;

    document.getElementById("editCondition").value =
    item.condition;

    document.getElementById("editModal").style.display =
    "flex";

}

// ==============================
// MODAL
// ==============================

function closeModal(){

    document.getElementById("editModal").style.display =
    "none";

}

document.getElementById("saveEditBtn").addEventListener("click",function(){

    const item = inventory.find(function(equipment){

        return equipment.id===currentEditID;

    });

    if(!item){

        return;

    }

    const newName =
    document.getElementById("editEquipmentName").value.trim();

    // Prevent duplicates except for the current equipment
    const duplicate = inventory.find(function(equipment){

        return equipment.name.toLowerCase() === newName.toLowerCase()
            && equipment.id !== currentEditID;

    });

    if(duplicate){

        showMessage("Equipment name already exists.","error");

        return;

    }

    fetch(WEB_APP_URL,{

        method:"POST",

        headers:{

            "Content-Type":"text/plain;charset=utf-8"

        },

        body:JSON.stringify({

            action:"editEquipment",

            id:currentEditID,

            name:newName,

            category:document.getElementById("editCategory").value,

            condition:document.getElementById("editCondition").value

        })

    })

    .then(function(){

        closeModal();

        loadInventory();

        showMessage("Equipment updated successfully.","success");

    });

});

// ==============================
// INVENTORY TABLE
// ==============================

function renderInventory(){

    const tbody = document.querySelector("#inventoryTable tbody");

    tbody.innerHTML = "";

    inventory.forEach(function(item){

        let status = "";

        let className = "";

        if(item.quantity == 0){

            status = "Out of Stock";

            className = "out-stock";

        }

        else if(item.quantity <= 5){

            status = "Low Stock";

            className = "low-stock";

        }

        else{

            status = "Available";

            className = "available";

        }

        tbody.innerHTML += `

        <tr>

            <td>${item.id}</td>

            <td>${item.name}</td>

            <td>${item.category}</td>

            <td>${item.condition}</td>

            <td>${item.quantity}</td>

            <td class="${className}">${status}</td>

            <td>

                <button onclick="editEquipment('${item.id}')">

                    ✏️

                </button>

                <button onclick="deleteEquipment('${item.id}')">

                    🗑️

                </button>

            </td>

        </tr>

        `;

    });

}

// ==============================
// DELETE EQUIPMENT
// ==============================

function deleteEquipment(id){

    if(!confirm("Delete this equipment?")){

        return;

    }

    inventory = inventory.filter(function(item){

        return item.id !== id;

    });

    fetch(WEB_APP_URL,{

        method:"POST",

        headers:{

            "Content-Type":"text/plain;charset=utf-8"

        },

        body:JSON.stringify({

            action:"deleteEquipment",

            id:id

        })

    })

    .then(function(){

        loadInventory();

        showMessage("Equipment deleted.","success");

    });

}

// ==============================
// DASHBOARD
// ==============================

function updateDashboard(){

    let totalStock = 0;

    let borrowed = 0;

    let lowStock = 0;

    inventory.forEach(function(item){

        totalStock += Number(item.quantity);

        if(Number(item.quantity) <= 5){

            lowStock++;

        }

    });

    transactionHistory.forEach(function(item){

        if(item.transaction === "Release"){

            borrowed += Number(item.quantity);

        }

        else if(item.transaction === "Return"){

            borrowed -= Number(item.quantity);

        }

    });

    if(borrowed < 0){

        borrowed = 0;

    }

    document.getElementById("totalEquipment").innerHTML = inventory.length;

    document.getElementById("totalStock").innerHTML = totalStock;

    document.getElementById("borrowedEquipment").innerHTML = borrowed;

    document.getElementById("lowStock").innerHTML = lowStock;

}

// ==============================
// DROPDOWNS
// ==============================

function updateDropdowns(){

    const restock = document.getElementById("restockEquipment");

    const transaction = document.getElementById("transactionEquipment");

    restock.innerHTML = "";

    transaction.innerHTML = "";

    inventory.forEach(function(item){

        restock.innerHTML += `

            <option value="${item.id}">

                ${item.name}

            </option>

        `;

        transaction.innerHTML += `

            <option value="${item.id}">

                ${item.name}

            </option>

        `;

    });

}

// ==============================
// CLEAR FORM
// ==============================

function clearAddEquipmentForm(){

    document.getElementById("equipmentName").value = "";

    document.getElementById("category").value = "";

    document.getElementById("initialQuantity").value = "";

    document.getElementById("condition").value = "";

}

document.getElementById("cancelEditBtn").addEventListener("click", function(){

    editingEquipment = null;

    clearAddEquipmentForm();

    document.getElementById("initialQuantity").disabled = false;

    document.getElementById("addEquipmentBtn").innerHTML =
    "Add Equipment";

    this.style.display = "none";

});

document.getElementById("restockBtn").addEventListener("click", restockEquipment);

// ==============================
// RESTOCK EQUIPMENT
// ==============================

function restockEquipment() {

    const equipmentID = document.getElementById("restockEquipment").value;

    const quantity = parseInt(document.getElementById("restockQuantity").value);

    if (isNaN(quantity) || quantity <= 0) {

        showMessage("Please enter a valid quantity.", "error");

        return;

    }

    const item = inventory.find(function (equipment) {

        return equipment.id === equipmentID;

    });

    if (!item) {

        showMessage("Equipment not found.", "error");

        return;

    }

    fetch(WEB_APP_URL, {

        method: "POST",

        headers: {

            "Content-Type": "text/plain;charset=utf-8"

        },

        body: JSON.stringify({

            action: "restockEquipment",

            id: item.id,

            name: item.name,

            quantity: quantity

        })

    })

    .then(function () {

        clearRestockForm();

        loadInventory();

        showMessage(quantity + " item(s) added successfully.", "success");

    })

    .catch(function (error) {

        console.error(error);

    });

}

function clearRestockForm(){

    document.getElementById("restockQuantity").value="";

}

function addTransaction(

    equipment,

    transaction,

    quantity,

    remaining,

    borrower,

    purpose

){

    transactionHistory.push({

        date:new Date().toLocaleString(),

        equipment,

        transaction,

        quantity,

        remaining,

        borrower,

        purpose

    });

    renderTransactionHistory();

}

function renderTransactionHistory(){

    const tbody = document.querySelector("#historyTable tbody");

    tbody.innerHTML = "";

    transactionHistory.forEach(function(item,index){

        tbody.innerHTML += `

        <tr>

            <td>${index+1}</td>

            <td>${new Date(item.date).toLocaleString()}</td>

            <td>${item.equipment}</td>

            <td>${item.transaction}</td>

            <td>${item.quantity}</td>

            <td>${item.remaining}</td>

            <td>${item.borrower}</td>

            <td>${item.purpose}</td>

        </tr>

        `;

    });

}

function showMessage(message,type){

    const box=document.getElementById("message");

    box.innerHTML=message;

    if(type==="success"){

        box.style.borderLeft="6px solid #22c55e";

        box.style.background="#dcfce7";

    }

    else if(type==="error"){

        box.style.borderLeft="6px solid #ef4444";

        box.style.background="#fee2e2";

    }

    else{

        box.style.borderLeft="6px solid #2563eb";

        box.style.background="#dbeafe";

    }

}

document.getElementById("transactionBtn").addEventListener("click", function () {

    const transactionType = document.getElementById("transactionType").value;

    const equipmentID = document.getElementById("transactionEquipment").value;

    const borrower = document.getElementById("borrower").value.trim();

    const quantity = parseInt(document.getElementById("transactionQuantity").value);

    const purpose = document.getElementById("purpose").value.trim();

    if (borrower === "" || purpose === "" || isNaN(quantity) || quantity <= 0) {

        showMessage("Please complete all fields.", "error");

        return;

    }

    const item = inventory.find(function (equipment) {

        return equipment.id === equipmentID;

    });

    if (!item) {

        showMessage("Equipment not found.", "error");

        return;

    }

    if (transactionType === "Release" && quantity > item.quantity) {

        showMessage("Insufficient stock.", "error");

        return;

    }

    fetch(WEB_APP_URL, {

        method: "POST",

        headers: {

            "Content-Type": "text/plain;charset=utf-8"

        },

        body: JSON.stringify({

            action: "equipmentTransaction",

            id: item.id,

            name: item.name,

            transaction: transactionType,

            quantity: quantity,

            borrower: borrower,

            purpose: purpose

        })

    })

    .then(function () {

        clearTransactionForm();

        loadInventory();

        showMessage(transactionType + " completed successfully.", "success");

    })

    .catch(function (error) {

        console.error(error);

    });

});

function clearTransactionForm(){

    document.getElementById("borrower").value = "";

    document.getElementById("transactionQuantity").value = "";

    document.getElementById("purpose").value = "";

    document.getElementById("transactionType").value = "Release";

}

window.onload = function () {

    loadInventory();

};
