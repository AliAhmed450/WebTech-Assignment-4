    const menu = {
        Burger: [
            ["Zinger", 450],
            ["Beef", 550],
            ["Chicken", 350],
            ["None", 0],
        ],
        Pizza: [
            ["Small", 600],
            ["Medium", 950],
            ["Large", 1400],
            ["None", 0],
        ],
        Fries: [
            ["Regular", 150],
            ["Loaded", 350],
            ["Cheese", 300],
            ["None", 0],
        ],
        Beverage: [
            ["Pepsi", 100],
            ["Juice", 200],
            ["Shake", 300],
            ["None", 0],
        ],
        Dessert: [
            ["Ice Cream", 250],
            ["Brownie", 300],
            ["Cake", 350],
            ["None", 0],
        ],
        Sauce: [
            ["Garlic", 50],
            ["Mayo", 40],
            ["BBQ", 60],
            ["None", 0],
        ],
    };

    const get = (id) => document.getElementById(id);
    const money = (amount) =>
        "Rs. " +
        amount.toLocaleString("en-PK", { maximumFractionDigits: 2 });
    const form = get("customerForm");
    const quantity = get("quantity");
    const modal = get("reviewModal");
    let started = false;
    let reviewedBill = null;

    // Generate all radio buttons from the menu object.
    // Same name for each category ensures only one radio option is selected.
    function renderMenu() {
        for (const category in menu) {
            const group = document.createElement("fieldset");
            group.className = "category";
            const legend = document.createElement("legend");
            legend.textContent = category;
            group.appendChild(legend);
            menu[category].forEach(([item, price], index) => {
                const label = document.createElement("label");
                label.className = "option";
                const radio = document.createElement("input");
                radio.type = "radio";
                radio.name = category;
                radio.value = index;
                radio.checked = item === "None";
                const name = document.createElement("span");
                name.textContent = item;
                const cost = document.createElement("span");
                cost.className = "price";
                cost.textContent = money(price);
                label.append(radio, name, cost);
                group.appendChild(label);
            });
            get("menuGrid").appendChild(group);
        }
    }

    // Validate details (accepts mobile numbers with optional spaces, hyphens, or +).
    function validateCustomer() {
        const name = get("customerName");
        const contact = get("contact");
        name.setCustomValidity(
            name.value.trim() ? "" : "Please enter your name.",
        );
        const digits = contact.value.replace(/[\s-]/g, "");
        contact.setCustomValidity(
            /^\+?\d{10,15}$/.test(digits)
                ? ""
                : "Please enter a valid 10–15 digit contact number.",
        );
        return form.reportValidity();
    }

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!validateCustomer()) return;
        started = true;
        get("menuFieldset").disabled = false;
        get("billFieldset").disabled = false;
        get("startedMessage").hidden = false;
        get("confirmation").hidden = true;
        updateSubtotal();
    });
    // Clear custom validation when user edits the input.
    get("customerName").addEventListener("input", (event) =>
        event.target.setCustomValidity(""),
    );
    get("contact").addEventListener("input", (event) =>
        event.target.setCustomValidity(""),
    );

    // Read selected items, excluding None.
    function getSelectedItems() {
        const selected = [];
        for (const category in menu) {
            const chosen = document.querySelector(
                'input[name="' + category + '"]:checked',
            );
            const [item, price] = menu[category][Number(chosen.value)];
            if (item !== "None")
                selected.push({ category, item, price });
        }
        return selected;
    }

    // This pure function contains the bill rules and is easy to modify.
    function calculateBill(items, meals, orderType) {
        let unitTotal = 0;
        for (const item of items) unitTotal += item.price;
        const subtotal = unitTotal * meals;
        let rate = 0;
        if (subtotal >= 4000) rate = 0.15;
        else if (subtotal >= 2000) rate = 0.1;
        const discount = subtotal * rate;
        const delivery = orderType === "Home Delivery" ? 200 : 0;
        return {
            unitTotal,
            subtotal,
            rate,
            discount,
            delivery,
            final: subtotal - discount + delivery,
        };
    }

    function validQuantity() {
        const count = quantity.valueAsNumber;
        return Number.isInteger(count) && count >= 1 && count <= 10;
    }

    function updateSubtotal() {
        const items = getSelectedItems();
        const count = quantity.valueAsNumber;
        const bill = calculateBill(
            items,
            validQuantity() ? count : 0,
            get("orderType").value,
        );
        get("unitTotal").textContent = money(bill.unitTotal);
        get("mealCount").textContent = validQuantity() ? count : "—";
        get("liveSubtotal").textContent = validQuantity()
            ? money(bill.subtotal)
            : "—";
        get("orderError").hidden = true;
        get("confirmation").hidden = true;
    }

    get("menuGrid").addEventListener("change", updateSubtotal);
    quantity.addEventListener("input", updateSubtotal);

    function showError(message) {
        get("orderError").textContent = message;
        get("orderError").hidden = false;
    }

    get("placeOrder").addEventListener("click", () => {
        if (!started || !validateCustomer()) return;
        if (!validQuantity()) {
            showError("Enter a whole number of meals from 1 to 10.");
            quantity.reportValidity();
            return;
        }
        const items = getSelectedItems();
        if (items.length === 0) {
            showError("Please select at least one menu item.");
            return;
        }
        const meals = quantity.valueAsNumber;
        const orderType = get("orderType").value;
        reviewedBill = calculateBill(items, meals, orderType);
        showReview(items, meals, orderType, reviewedBill);
        get("orderError").hidden = true;
        modal.showModal();
    });

    // All customer data, rows and totals are generated at runtime using the DOM.
    function showReview(items, meals, orderType, bill) {
        const details = get("customerDetails");
        details.replaceChildren();
        const fields = {
            Customer: get("customerName").value.trim(),
            Contact: get("contact").value.trim(),
            "Order type": orderType,
            Meals: meals,
        };
        for (const key in fields) {
            const line = document.createElement("div");
            const label = document.createElement("strong");
            label.textContent = key + ": ";
            line.append(label, document.createTextNode(fields[key]));
            details.appendChild(line);
        }
        const tbody = get("reviewItems");
        tbody.replaceChildren();
        for (const item of items) {
            const row = document.createElement("tr");
            for (const value of [
                item.category,
                item.item,
                money(item.price),
                money(item.price * meals),
            ]) {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            }
            tbody.appendChild(row);
        }
        const totals = get("reviewTotals");
        totals.replaceChildren();
        const lines = [
            ["Subtotal", money(bill.subtotal)],
            [
                "Discount (" + bill.rate * 100 + "%)",
                "−" + money(bill.discount),
            ],
            ["Delivery charges", money(bill.delivery)],
            ["Final payable amount", money(bill.final)],
        ];
        lines.forEach(([label, value], i) => {
            const line = document.createElement("div");
            line.className = "summary-line" + (i === 3 ? " total" : "");
            const title = document.createElement("span");
            title.textContent = label;
            const amount = document.createElement("strong");
            amount.textContent = value;
            line.append(title, amount);
            totals.appendChild(line);
        });
    }

    get("modifyOrder").addEventListener("click", () => modal.close());
    get("closeModal").addEventListener("click", () => modal.close());
    get("confirmOrder").addEventListener("click", () => {
        modal.close();
        const message = get("confirmation");
        message.textContent =
            "Order confirmed! Thank you, " +
            get("customerName").value.trim() +
            ". Your payable amount is " +
            money(reviewedBill.final) +
            ".";
        message.hidden = false;
        message.focus();
    });

    // Reset meals only, preserving customer details for a new selection.
    get("reset").addEventListener("click", () => {
        for (const category in menu) {
            const index = menu[category].findIndex(
                (item) => item[0] === "None",
            );
            document.querySelector(
                'input[name="' + category + '"][value="' + index + '"]',
            ).checked = true;
        }
        quantity.value = 1;
        updateSubtotal();
    });

    renderMenu();
    updateSubtotal();
