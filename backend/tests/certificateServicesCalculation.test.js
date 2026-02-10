/**
 * Unit test for service payments calculation in certificate generation
 * 
 * This test covers the paz y salvo calculation for service payments (electricity, water, gas).
 * 
 * Business Logic:
 * - For a certificate of February 2026, include January 2026 services
 * - January 2026 services have due_date in January 2026 (e.g., '2026-01-31')
 * - Include: pending, overdue, and paid statuses
 * - paz y salvo = no pending or overdue services
 */

describe('Certificate Service Payments Calculation', () => {

  describe('filterServicePaymentsForCertificate', () => {
    
    it('should include pending service from previous month', () => {
      // February 2026 certificate, January 2026 service (pending)
      const payments = [
        { id: 1, type: 'electricity', amount: 150, status: 'pending', due_date: '2026-01-31' },
      ];
      const selectedYear = 2026;
      const selectedMonth = 2; // February
      
      const result = filterServicePayments(payments, selectedYear, selectedMonth);
      
      expect(result.length).toBe(1);
      expect(result[0].id).toBe(1);
    });

    it('should include overdue service from previous month', () => {
      // February 2026 certificate, January 2026 service (overdue)
      const payments = [
        { id: 1, type: 'water', amount: 80, status: 'overdue', due_date: '2026-01-31' },
      ];
      const selectedYear = 2026;
      const selectedMonth = 2;
      
      const result = filterServicePayments(payments, selectedYear, selectedMonth);
      
      expect(result.length).toBe(1);
      expect(result[0].status).toBe('overdue');
    });

    it('should include paid service from previous month', () => {
      // February 2026 certificate, January 2026 service (paid)
      const payments = [
        { id: 1, type: 'gas', amount: 60, status: 'paid', due_date: '2026-01-31' },
      ];
      const selectedYear = 2026;
      const selectedMonth = 2;
      
      const result = filterServicePayments(payments, selectedYear, selectedMonth);
      
      expect(result.length).toBe(1);
      expect(result[0].status).toBe('paid');
    });

    it('should exclude service from current period (not yet consumed)', () => {
      // February 2026 certificate, February 2026 service (current period)
      const payments = [
        { id: 1, type: 'electricity', amount: 150, status: 'pending', due_date: '2026-02-15' },
      ];
      const selectedYear = 2026;
      const selectedMonth = 2;
      
      const result = filterServicePayments(payments, selectedYear, selectedMonth);
      
      expect(result.length).toBe(0);
    });

    it('should include multiple services from previous month with different statuses', () => {
      // Comprehensive test with mixed data
      const payments = [
        // From current period (should be excluded)
        { id: 1, type: 'electricity', amount: 200, status: 'pending', due_date: '2026-02-15' },
        // From previous period with pending (should be included)
        { id: 2, type: 'electricity', amount: 180, status: 'pending', due_date: '2026-01-31' },
        // From previous period with overdue (should be included)
        { id: 3, type: 'water', amount: 75, status: 'overdue', due_date: '2026-01-31' },
        // From previous period with paid (should be included)
        { id: 4, type: 'gas', amount: 55, status: 'paid', due_date: '2026-01-31' },
        // Approved (should be excluded)
        { id: 5, type: 'electricity', amount: 190, status: 'approved', due_date: '2026-01-31' },
        // From earlier period (should be excluded - only previous month included)
        { id: 6, type: 'water', amount: 90, status: 'overdue', due_date: '2025-12-31' },
      ];
      const selectedYear = 2026;
      const selectedMonth = 2;
      
      const result = filterServicePayments(payments, selectedYear, selectedMonth);
      
      // Should include: id 2, 3, 4 (3 payments - only January due dates, excluding approved)
      expect(result.length).toBe(3);
      expect(result.map(p => p.id)).toEqual([2, 3, 4]);
    });

    it('should handle January (month 1) correctly', () => {
      // January 2026 certificate, December 2025 services
      const payments = [
        { id: 1, type: 'electricity', amount: 150, status: 'pending', due_date: '2025-12-31' },
        { id: 2, type: 'water', amount: 80, status: 'paid', due_date: '2025-12-31' },
        { id: 3, type: 'gas', amount: 60, status: 'overdue', due_date: '2025-12-31' },
        // January 2026 service (should be excluded)
        { id: 4, type: 'electricity', amount: 200, status: 'pending', due_date: '2026-01-31' },
      ];
      const selectedYear = 2026;
      const selectedMonth = 1; // January
      
      const result = filterServicePayments(payments, selectedYear, selectedMonth);
      
      expect(result.length).toBe(3);
      expect(result.map(p => p.id)).toEqual([1, 2, 3]);
    });

  });

  describe('calculateServiceTotals', () => {
    
    it('should calculate correct cumulative service amount', () => {
      const payments = [
        { id: 1, type: 'electricity', amount: 180, status: 'pending', due_date: '2026-01-31' },
        { id: 2, type: 'water', amount: 75, status: 'overdue', due_date: '2026-01-31' },
        { id: 3, type: 'gas', amount: 55, status: 'paid', due_date: '2026-01-31' },
      ];
      
      const totals = calculateServiceTotals(payments);
      
      // Electricity: 180 (pending)
      expect(totals.electricity.pending).toBe(180);
      expect(totals.electricity.total).toBe(180);
      
      // Water: 75 (overdue)
      expect(totals.water.overdue).toBe(75);
      expect(totals.water.total).toBe(75);
      
      // Gas: 55 (paid)
      expect(totals.gas.paid).toBe(55);
      expect(totals.gas.total).toBe(55);
      
      // Overall totals
      expect(totals.totalPending).toBe(180);
      expect(totals.totalOverdue).toBe(75);
      expect(totals.totalPaid).toBe(55);
      expect(totals.grandTotal).toBe(310);
    });

    it('should return zero when no services to calculate', () => {
      const payments = [];
      
      const totals = calculateServiceTotals(payments);
      
      expect(totals.grandTotal).toBe(0);
    });

  });

  describe('isPazYSalvoForServices', () => {
    
    it('should return true when only paid services exist', () => {
      const payments = [
        { id: 1, type: 'electricity', amount: 100, status: 'paid', due_date: '2026-01-31' },
      ];
      
      const result = checkPazYSalvo(payments);
      
      expect(result).toBe(true);
    });

    it('should return false when pending services exist', () => {
      const payments = [
        { id: 1, type: 'electricity', amount: 100, status: 'pending', due_date: '2026-01-31' },
      ];
      
      const result = checkPazYSalvo(payments);
      
      expect(result).toBe(false);
    });

    it('should return false when overdue services exist', () => {
      const payments = [
        { id: 1, type: 'water', amount: 80, status: 'overdue', due_date: '2026-01-31' },
      ];
      
      const result = checkPazYSalvo(payments);
      
      expect(result).toBe(false);
    });

    it('should return true when no services exist', () => {
      const payments = [];
      
      const result = checkPazYSalvo(payments);
      
      expect(result).toBe(true);
    });

    it('should return false when mixed paid and pending exist', () => {
      const payments = [
        { id: 1, type: 'electricity', amount: 150, status: 'paid', due_date: '2026-01-31' },
        { id: 2, type: 'water', amount: 75, status: 'pending', due_date: '2026-01-31' },
        { id: 3, type: 'gas', amount: 55, status: 'paid', due_date: '2026-01-31' },
      ];
      
      const result = checkPazYSalvo(payments);
      
      expect(result).toBe(false); // Has pending, so not paz y salvo
    });

  });

  describe('comprehensive paz y salvo calculation', () => {
    
    it('should calculate paz y salvo correctly with mixed service payments', () => {
      // February 2026 certificate - January 2026 services
      const payments = [
        // January 2026 services (should be included)
        { id: 1, type: 'electricity', amount: 86700, status: 'paid', due_date: '2026-01-31' },
        { id: 2, type: 'water', amount: 82000, status: 'paid', due_date: '2026-01-31' },
        { id: 3, type: 'gas', amount: 35000, status: 'paid', due_date: '2026-01-31' },
      ];
      const selectedYear = 2026;
      const selectedMonth = 2;
      
      const filtered = filterServicePayments(payments, selectedYear, selectedMonth);
      const totals = calculateServiceTotals(filtered);
      const isPazYSalvo = checkPazYSalvo(filtered);
      
      // Should filter all 3 payments
      expect(filtered.length).toBe(3);
      
      // Should all be paid
      expect(totals.totalPaid).toBe(203700);
      expect(totals.totalPending).toBe(0);
      expect(totals.totalOverdue).toBe(0);
      expect(totals.grandTotal).toBe(203700);
      
      // Should be paz y salvo because no pending/overdue
      expect(isPazYSalvo).toBe(true);
    });

    it('should not be paz y salvo when there are pending services', () => {
      // February 2026 certificate - January 2026 services with one pending
      const payments = [
        { id: 1, type: 'electricity', amount: 86700, status: 'paid', due_date: '2026-01-31' },
        { id: 2, type: 'water', amount: 82000, status: 'pending', due_date: '2026-01-31' },
        { id: 3, type: 'gas', amount: 35000, status: 'paid', due_date: '2026-01-31' },
      ];
      const selectedYear = 2026;
      const selectedMonth = 2;
      
      const filtered = filterServicePayments(payments, selectedYear, selectedMonth);
      const totals = calculateServiceTotals(filtered);
      const isPazYSalvo = checkPazYSalvo(filtered);
      
      expect(filtered.length).toBe(3);
      expect(totals.totalPaid).toBe(121700);
      expect(totals.totalPending).toBe(82000);
      expect(isPazYSalvo).toBe(false);
    });

  });

});

// Helper functions implementing the certificate service payment logic

/**
 * Filter service payments for certificate generation
 * 
 * Rules:
 * 1. Include only service payments (electricity, water, gas)
 * 2. Include services from previous month (due_date in previous month)
 * 3. Exclude services from current period
 * 4. Include all statuses: pending, overdue, paid
 * 5. Exclude approved status
 * 
 * @param {Array} payments - All payment records
 * @param {number} selectedYear - Year selected in certificate
 * @param {number} selectedMonth - Month selected in certificate (1-12)
 * @returns {Array} Filtered service payments
 */
function filterServicePayments(payments, selectedYear, selectedMonth) {
  // Calculate previous month
  let prevMonth = selectedMonth - 1;
  let prevYear = selectedYear;
  
  if (prevMonth < 1) {
    prevMonth = 12;
    prevYear = selectedYear - 1;
  }
  
  // Services consumed in previous month have due_date in previous month
  // For February 2026 certificate, services should have due_date in January 2026
  const prevMonthStr = String(prevMonth).padStart(2, '0');
  const prevMonthDueDate = `${prevYear}-${prevMonthStr}-`;
  
  return payments.filter(payment => {
    // Only service payments
    const serviceTypes = ['electricity', 'water', 'gas'];
    if (!serviceTypes.includes(payment.type)) {
      return false;
    }
    
    // Check if due_date is in previous month
    if (!payment.due_date.startsWith(prevMonthDueDate)) {
      return false;
    }
    
    // Exclude approved status
    if (payment.status === 'approved') {
      return false;
    }
    
    // Include pending, overdue, and paid
    return true;
  });
}

/**
 * Calculate service payment totals for certificate
 * 
 * @param {Array} payments - Filtered service payments
 * @returns {Object} Totals by service type and overall
 */
function calculateServiceTotals(payments) {
  const totals = {
    electricity: { pending: 0, overdue: 0, paid: 0, total: 0 },
    water: { pending: 0, overdue: 0, paid: 0, total: 0 },
    gas: { pending: 0, overdue: 0, paid: 0, total: 0 },
    totalPending: 0,
    totalOverdue: 0,
    totalPaid: 0,
    grandTotal: 0
  };
  
  payments.forEach(payment => {
    const amount = parseFloat(payment.amount);
    const service = payment.type;
    
    totals[service][payment.status] += amount;
    totals[service].total += amount;
    
    if (payment.status === 'pending') totals.totalPending += amount;
    else if (payment.status === 'overdue') totals.totalOverdue += amount;
    else if (payment.status === 'paid') totals.totalPaid += amount;
    
    totals.grandTotal += amount;
  });
  
  return totals;
}

/**
 * Check if client is paz y salvo for services
 * 
 * paz y salvo = no pending or overdue services
 * (paid services are okay)
 * 
 * @param {Array} payments - Filtered service payments
 * @returns {boolean} True if paz y salvo
 */
function checkPazYSalvo(payments) {
  // paz y salvo if no pending or overdue
  const hasPendingOrOverdue = payments.some(p => 
    p.status === 'pending' || p.status === 'overdue'
  );
  
  return !hasPendingOrOverdue;
}
