const storageKey = 'pertama-web-expenses';
const parseAmount = (value) => Number(String(value).replace(/[^0-9]/g, '')) || 0;

function loadExpenses() {
	try {
		const savedExpenses = JSON.parse(localStorage.getItem(storageKey) || '[]');
		return Array.isArray(savedExpenses) ? savedExpenses.map((item) => ({
			...item,
			amount: parseAmount(item.amount)
		})) : [];
	} catch (error) {
		return [];
	}
}

let expenses = loadExpenses();
const today = new Date();
const dateKey = (date) => date.toISOString().slice(0, 10);
const currentDate = dateKey(today);
const formatMoney = (value) => `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Math.round(value))}`;
const toAmount = (value) => parseAmount(value);
const formatDate = (value, long = false) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: long ? 'long' : 'short', year: long ? 'numeric' : undefined }).format(new Date(value + 'T00:00:00'));
const icons = { Makanan: '🍽', Transportasi: '↗', Belanja: '◈', Tagihan: '▤', Hiburan: '♪', Lainnya: '•' };

document.getElementById('todayLabel').textContent = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(today);
document.getElementById('formDate').textContent = formatDate(currentDate, true);
document.getElementById('expenseDate').value = currentDate;
document.getElementById('filterDate').value = '';
document.getElementById('summaryMonth').value = currentDate.slice(0, 7);

function save() {
	localStorage.setItem(storageKey, JSON.stringify(expenses));
}

function showToast(message) {
	const toast = document.getElementById('toast');
	toast.textContent = message;
	toast.classList.add('show');
	setTimeout(() => toast.classList.remove('show'), 2200);
}

function renderMonthlySummary() {
	const selectedMonth = document.getElementById('summaryMonth').value;
	const monthlyExpenses = expenses.filter((item) => item.date.startsWith(selectedMonth));
	const total = monthlyExpenses.reduce((sum, item) => sum + toAmount(item.amount), 0);
	document.getElementById('monthlyTotal').textContent = formatMoney(total);
	document.getElementById('monthlyCount').textContent = monthlyExpenses.length;
	document.getElementById('monthlyAverage').textContent = formatMoney(monthlyExpenses.length ? total / monthlyExpenses.length : 0);
	document.getElementById('monthlySubtitle').textContent = `Ringkasan ${new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(`${selectedMonth}-01T00:00:00`))}.`;
}

function render() {
	const selectedDate = document.getElementById('filterDate').value;
	const filteredExpenses = selectedDate ? expenses.filter((item) => item.date === selectedDate) : expenses;
	const visible = filteredExpenses.sort((a, b) => b.createdAt - a.createdAt);
	const summaryExpenses = selectedDate ? visible : expenses.filter((item) => item.date === currentDate);
	const total = summaryExpenses.reduce((sum, item) => sum + toAmount(item.amount), 0);
	document.getElementById('totalToday').textContent = formatMoney(total);
	document.getElementById('countToday').textContent = summaryExpenses.length;
	document.getElementById('averageToday').textContent = formatMoney(summaryExpenses.length ? total / summaryExpenses.length : 0);
	document.getElementById('listSubtitle').textContent = selectedDate ? (selectedDate === currentDate ? 'Transaksi hari ini.' : `Transaksi pada ${formatDate(selectedDate, true)}.`) : 'Transaksi dipisahkan berdasarkan tanggal.';
	const grouped = summaryExpenses.reduce((result, item) => {
		result[item.category] = (result[item.category] || 0) + toAmount(item.amount);
		return result;
	}, {});
	const categoryColors = ['green', 'yellow', 'blue', ''];
	document.getElementById('categorySummary').innerHTML = Object.entries(grouped).map(([name, value], index) => `<div class="category-row"><span class="category-name"><i class="dot ${categoryColors[index % categoryColors.length]}"></i>${name}</span><span class="category-total">${formatMoney(value)}</span></div>`).join('') || '<div class="category-row"><span class="category-name"><i class="dot green"></i>Belum ada kategori</span><span class="category-total">-</span></div>';
	const groupedByDate = Object.groupBy ? Object.groupBy(visible, (item) => item.date) : visible.reduce((result, item) => { (result[item.date] ||= []).push(item); return result; }, {});
	document.getElementById('expenseList').innerHTML = visible.length ? Object.entries(groupedByDate).map(([date, items]) => `<section class="date-group"><h3 class="date-group-title">${formatDate(date, true)}</h3>${items.map((item) => `<article class="expense-item"><div class="expense-icon">${icons[item.category] || '•'}</div><div><p class="expense-title">${escapeHtml(item.description)}</p><p class="expense-meta">${item.category} · ${item.time}</p></div><strong class="expense-amount">${formatMoney(item.amount)}</strong><button type="button" class="delete-button" data-id="${item.id}" aria-label="Hapus ${escapeHtml(item.description)}" title="Hapus catatan">Hapus</button></article>`).join('')}</section>`).join('') : '<div class="empty-state">Belum ada catatan untuk tanggal ini.<br>Mulai dari satu pengeluaran kecil.</div>';
	renderMonthlySummary();
}

function escapeHtml(value) {
	return value.replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]));
}

document.getElementById('expenseForm').addEventListener('submit', (event) => {
	event.preventDefault();
	const description = document.getElementById('description').value.trim();
	const amount = parseAmount(document.getElementById('amount').value);
	const category = document.getElementById('category').value;
	const expenseDate = document.getElementById('expenseDate').value;
	if (!description || !amount || amount < 1 || !expenseDate) return;
	expenses.push({ id: Date.now(), description, amount, category, date: expenseDate, time: new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(new Date()), createdAt: Date.now() });
	save();
	event.target.reset();
	document.getElementById('expenseDate').value = currentDate;
	document.getElementById('formDate').textContent = formatDate(currentDate, true);
	document.getElementById('filterDate').value = '';
	render();
	showToast('Catatan berhasil disimpan');
});

document.getElementById('filterDate').addEventListener('change', render);
document.getElementById('expenseDate').addEventListener('change', (event) => {
	if (event.target.value) document.getElementById('formDate').textContent = formatDate(event.target.value, true);
});
document.getElementById('summaryMonth').addEventListener('change', renderMonthlySummary);
document.getElementById('showAllDates').addEventListener('click', () => {
	document.getElementById('filterDate').value = '';
	render();
});
document.getElementById('expenseList').addEventListener('click', (event) => {
	const button = event.target.closest('.delete-button');
	if (!button) return;
	expenses = expenses.filter((item) => item.id !== Number(button.dataset.id));
	save();
	render();
	showToast('Catatan dihapus');
});

render();
