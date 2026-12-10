export function formatCurrency(amount, symbol = '₹') {
  const num = Number(amount) || 0;
  return `${symbol}${num.toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysUntil(dateStr) {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function generateId(prefix) {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${random}`;
}

export function normalizePhoneNumber(phone = '') {
  return String(phone).replace(/\D/g, '');
}

export function getEventStartTime(event) {
  return event.startTime || event.time || '19:00';
}

export function getEventEndTime(event) {
  if (event.endTime) return event.endTime;
  const [hours, minutes] = getEventStartTime(event).split(':').map(Number);
  const endMinutes = Math.min(hours * 60 + minutes + 4 * 60, 23 * 60 + 59);
  return `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(
    endMinutes % 60
  ).padStart(2, '0')}`;
}

export function formatTimeRange(event) {
  const formatTime = (time) =>
    new Date(`1970-01-01T${time}:00`).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
  return `${formatTime(getEventStartTime(event))} – ${formatTime(getEventEndTime(event))}`;
}

export function timeRangesOverlap(startA, endA, startB, endB) {
  if (![startA, endA, startB, endB].every((time) => /^\d{2}:\d{2}$/.test(time))) {
    return false;
  }
  return startA < endB && startB < endA;
}

export function computeOrderFinancials(order, payments = []) {
  const orderPayments = payments.filter((p) => p.orderId === order.id);
  const amountPaid = orderPayments.reduce(
    (sum, p) => sum + Math.max(0, Number(p.amount) || 0),
    0
  );
  const totalAmount = Number(order.totalAmount) || 0;
  const remainingAmount = Math.max(0, totalAmount - amountPaid);
  const overpaidAmount = Math.max(0, amountPaid - totalAmount);

  let paymentStatus = 'Pending';
  if (totalAmount > 0 && amountPaid >= totalAmount) {
    paymentStatus = 'Paid';
  } else if (amountPaid > 0) {
    paymentStatus = 'Partially Paid';
  }

  return {
    totalAmount,
    amountPaid,
    remainingAmount,
    overpaidAmount,
    paymentStatus,
    orderPayments,
  };
}
