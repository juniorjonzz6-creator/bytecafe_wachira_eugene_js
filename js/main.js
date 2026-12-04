// =====================================================================
// main.js – The Byte Café
// Team: Partner A ___Joseph Wachira COM/3449/26________________  Partner B ___Eugene Michael Ochieng COM/3499/26_________________
//
// Loaded with <script type="module">, so it runs after the HTML is parsed.
// Work through the PARTS in order. Write a short comment above each
// piece of code you add, saying WHY it is there.
// =====================================================================
import {
  formatPrice, greeting, isOpen, filterByCategory, searchItems,
  orderTotal, countItems, addToOrder, removeFromOrder, decreaseQty,
} from './logic.js';

console.log('main.js is running');                    // PART 0: check the console

// ---------------------------------------------------------------------
// PART 3 – DOM basics: select elements and change their content
// ---------------------------------------------------------------------
const now = new Date();

// 3a. Put the current year into <span id="year"> in the footer
document.querySelector('#year').textContent = now.getFullYear();

// 3b. Put greeting(hour) + "!" into <p id="greeting"> (hour = now.getHours())
document.querySelector('#greeting').textContent = `${greeting(now.getHours())}!`;

// 3c. Use isOpen(day, hour) to fill <p id="open-status">:
//     "Open now" + class is-open, or "Closed – see you soon" + class is-closed
const openStatus = document.querySelector('#open-status');
if (isOpen(now.getDay(), now.getHours())) {
  openStatus.textContent = 'Open now';
  openStatus.classList.add('is-open');
} else {
  openStatus.textContent = 'Closed – see you soon';
  openStatus.classList.add('is-closed');
}

// Extension 4: toggle dark mode and remember the choice in localStorage.
const themeButton = document.createElement('button');
themeButton.type = 'button';
themeButton.className = 'theme-toggle';
const savedTheme = localStorage.getItem('byteCafeTheme');
document.body.classList.toggle('dark', savedTheme === 'dark');
themeButton.textContent = savedTheme === 'dark' ? 'Light mode' : 'Dark mode';
themeButton.setAttribute('aria-pressed', savedTheme === 'dark' ? 'true' : 'false');
themeButton.addEventListener('click', () => {
  const darkEnabled = document.body.classList.toggle('dark');
  themeButton.textContent = darkEnabled ? 'Light mode' : 'Dark mode';
  themeButton.setAttribute('aria-pressed', darkEnabled ? 'true' : 'false');
  localStorage.setItem('byteCafeTheme', darkEnabled ? 'dark' : 'light');
});
document.querySelector('.site-header').append(themeButton);


// ---------------------------------------------------------------------
// Application state: the data the page is drawn from
// ---------------------------------------------------------------------
let menu = [];                 // PART 8: fetch this from data/menu.json
let category = 'all';          // the active filter button
let searchText = '';           // what is typed in the search box
let order = loadOrder();       // PART 6: restore the browser-saved order
let sortMode = 'name';

// ---------------------------------------------------------------------
// PART 4 – Render the menu: create one table row per item
// ---------------------------------------------------------------------
const menuBody = document.querySelector('#menu-body');
const menuStatus = document.querySelector('#menu-status');

// 4a. Return a <tr> with five <td>s: name, description, size, price, Add button
function createRow(item) {
  const tr = document.createElement('tr');

  const name = document.createElement('td');
  name.textContent = item.name;

  // 4a: create each remaining cell and store the item id on the button.
  const description = document.createElement('td');
  description.textContent = item.description;

  const size = document.createElement('td');
  size.textContent = item.size;

  const price = document.createElement('td');
  price.textContent = item.price;
  price.classList.add('num');

  const action = document.createElement('td');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'add-btn';
  button.textContent = 'Add';
  button.dataset.id = item.id;
  button.setAttribute('aria-label', `Add ${item.name} to your order`);
  action.append(button);

  tr.append(name, description, size, price, action);
  return tr;
}

// 4b. Empty the table body, then add one row per visible item
function renderMenu() {
  // 5c: combine category filtering and text search for the visible items.
  let visible = searchItems(filterByCategory(menu, category), searchText);
  visible = [...visible];
  if (sortMode === 'name') {
    visible.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortMode === 'price-low') {
    visible.sort((a, b) => a.price - b.price);
  } else if (sortMode === 'price-high') {
    visible.sort((a, b) => b.price - a.price);
  }

  menuBody.replaceChildren();
  for (const item of visible) {
    menuBody.append(createRow(item));
  }

  if (visible.length === 0) {
    menuStatus.textContent = 'No items match your search.';
  } else {
    menuStatus.textContent = `Showing ${visible.length} of ${menu.length} items`;
  }
}

// ---------------------------------------------------------------------
// PART 5 – Events: filter buttons and the search box
// ---------------------------------------------------------------------
// 5a. Filter buttons (one listener on .filters)
const filters = document.querySelector('.filters');
filters.addEventListener('click', (event) => {
  const button = event.target.closest('.filter');
  if (!button) return;

  category = button.dataset.category;
  for (const b of filters.querySelectorAll('.filter')) {
    b.classList.toggle('is-active', b === button);
  }
  renderMenu();
});

// 5b. Search box ("input" event)
document.querySelector('#search').addEventListener('input', (event) => {
  searchText = event.target.value;
  renderMenu();
});

// Extension 1: sort the filtered menu without changing the original menu data.
const menuTools = document.querySelector('.menu-tools');
const sortControl = document.createElement('div');
sortControl.className = 'sort-control';
sortControl.innerHTML = `
  <label for="sort-menu">Sort menu</label>
  <select id="sort-menu">
    <option value="name">Name</option>
    <option value="price-low">Price: low to high</option>
    <option value="price-high">Price: high to low</option>
  </select>
`;
menuTools.append(sortControl);
document.querySelector('#sort-menu').addEventListener('change', (event) => {
  sortMode = event.target.value;
  renderMenu();
});

// Extension 3: Escape clears the search and restores the full menu.
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const searchBox = document.querySelector('#search');
  searchBox.value = '';
  searchText = '';
  renderMenu();
  searchBox.focus();
});


// ---------------------------------------------------------------------
// PART 6 – The order: event delegation + localStorage
// ---------------------------------------------------------------------
const orderList = document.querySelector('#order-list');
const orderEmpty = document.querySelector('#order-empty');

// 6a. ONE click listener on menuBody for every Add button
menuBody.addEventListener('click', (event) => {
  const button = event.target.closest('.add-btn');
  if (!button) return;

  const id = Number(button.dataset.id);
  const item = menu.find((m) => m.id === id);
  if (!item) return;
  order = addToOrder(order, item);
  saveOrder();
  renderOrder();
});

// 6b. Draw the order (given – read it carefully, you will be asked about it)
function renderOrder() {
  orderList.replaceChildren();
  for (const line of order) {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.className = 'item-name';
    name.textContent = line.name;
    const qty = document.createElement('span');
    qty.className = 'qty';
    qty.textContent = `× ${line.qty}`;
    const linePrice = document.createElement('span');
    linePrice.className = 'line-price';
    linePrice.textContent = formatPrice(line.price * line.qty);
    const quantity = document.createElement('div');
    quantity.className = 'quantity-controls';
    const decrease = document.createElement('button');
    decrease.type = 'button';
    decrease.className = 'qty-btn';
    decrease.dataset.action = 'decrease';
    decrease.dataset.id = line.id;
    decrease.setAttribute('aria-label', `Decrease ${line.name} quantity`);
    decrease.textContent = '−';
    const increase = document.createElement('button');
    increase.type = 'button';
    increase.className = 'qty-btn';
    increase.dataset.action = 'increase';
    increase.dataset.id = line.id;
    increase.setAttribute('aria-label', `Increase ${line.name} quantity`);
    increase.textContent = '+';
    quantity.append(decrease, increase);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-btn';
    remove.dataset.id = line.id;
    remove.setAttribute('aria-label', `Remove ${line.name}`);
    remove.textContent = '×';
    li.append(name, qty, quantity, linePrice, remove);
    orderList.append(li);
  }

  orderEmpty.hidden = order.length > 0;
  document.querySelector('#order-total').textContent = formatPrice(orderTotal(order));
  document.querySelector('#order-count').textContent = countItems(order);
}

// 6c. Remove buttons (delegation on orderList) and the "Clear order" button
orderList.addEventListener('click', (event) => {
  const quantityButton = event.target.closest('.qty-btn');
  if (quantityButton) {
    const id = Number(quantityButton.dataset.id);
    if (quantityButton.dataset.action === 'increase') {
      const line = order.find((item) => item.id === id);
      if (line) order = addToOrder(order, line);
    } else {
      order = decreaseQty(order, id);
    }
    saveOrder();
    renderOrder();
    return;
  }

  const button = event.target.closest('.remove-btn');
  if (!button) return;

  order = removeFromOrder(order, Number(button.dataset.id));
  saveOrder();
  renderOrder();
});

document.querySelector('#clear-order').addEventListener('click', () => {
  order = [];
  saveOrder();
  renderOrder();
});

// 6d. saveOrder() and loadOrder() with localStorage
function saveOrder() {
  localStorage.setItem('byteCafeOrder', JSON.stringify(order));
}

function loadOrder() {
  const saved = localStorage.getItem('byteCafeOrder');
  return saved ? JSON.parse(saved) : [];
}


// ---------------------------------------------------------------------
// PART 7 – Form validation with the Constraint Validation API
// ---------------------------------------------------------------------
const form = document.querySelector('#booking-form');
const result = document.querySelector('#booking-result');

// 7a. Turn off the browser's own bubbles: we show our own messages
form.noValidate = true;

// 7b. messageFor(input): return a message for the first problem, or ''
function messageFor(input) {
  const v = input.validity;
  if (v.valueMissing) return 'Please fill in this field.';
  if (v.typeMismatch) return 'Please enter a valid email address.';
  if (v.tooShort) return `Please enter at least ${input.minLength} characters.`;
  if (v.rangeUnderflow || v.rangeOverflow) {
    return `Guests must be between ${input.min} and ${input.max}.`;
  }
  if (v.customError) return input.validationMessage;
  return '';
}

// 7c. checkField(input): show the message under the field; return true if valid
function checkField(input) {
  if (input.id === 'date' && input.value) {
    const d = new Date();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const today = `${d.getFullYear()}-${month}-${day}`;
    input.setCustomValidity(input.value < today ? 'The date cannot be in the past.' : '');
  }

  const message = messageFor(input);
  document.querySelector(`#${input.id}-error`).textContent = message;
  input.classList.toggle('is-invalid', message !== '');
  input.setAttribute('aria-invalid', message !== '');
  return message === '';
}

// 7d. Check each input when the user leaves it ("blur")
const fields = form.querySelectorAll('input');
for (const input of fields) {
  input.addEventListener('blur', () => checkField(input));
}

// 7e. Character counter for the message box
const messageBox = document.querySelector('#message');
messageBox.addEventListener('input', () => {
  const count = messageBox.value.length;
  document.querySelector('#message-count').textContent = `${count} / 200 characters`;
});

// 7f. On submit: stop the page reloading, check every field, show the result
form.addEventListener('submit', (event) => {
  event.preventDefault();

  let allValid = true;
  for (const input of fields) {
    if (!checkField(input)) allValid = false;
  }
  if (!allValid) {
    form.querySelector('.is-invalid').focus();
    result.textContent = '';
    return;
  }

  const data = Object.fromEntries(new FormData(form));
  result.textContent =
    `Thank you, ${data.name}! Your table for ${data.guests} on ${data.date} is requested.`;
  form.reset();
  document.querySelector('#message-count').textContent = '0 / 200 characters';
});


// ---------------------------------------------------------------------
// PART 8 – Load the menu with fetch() and async/await
// ---------------------------------------------------------------------
// 8a. async function loadMenu() { … }
async function loadMenu() {
  menuStatus.textContent = 'Loading the menu…';
  menuStatus.classList.remove('is-error');
  try {
    const response = await fetch('data/menu.json');
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    menu = await response.json();
    renderMenu();
  } catch (error) {
    console.error('Could not load the menu:', error);
    menuStatus.textContent = 'Sorry, the menu could not be loaded. Please try again.';
    menuStatus.classList.add('is-error');
  }
}

// ---------------------------------------------------------------------
// Start the page
// ---------------------------------------------------------------------
loadMenu();
renderOrder();
