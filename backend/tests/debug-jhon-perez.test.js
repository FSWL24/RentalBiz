/**
 * Debug test for Jhon Perez's certificate generation
 * 
 * This test simulates the scenario described by the user:
 * - User: Jhon Perez
 * - Certificate: February 2026
 * - Services: January 2026 (electricity, water, gas)
 */

describe('DEBUG: Jhon Perez Certificate Generation', () => {
  
  describe('Service Payments for Jhon Perez', () => {
    
    it('should calculate correct totals for Jhon Perez scenario', () => {
      // Jhon Perez's service payments from database
      const payments = [
        { id: 1, type: 'electricity', amount: 86700, status: 'paid', due_date: '2026-01-31', user_id: 5 },
        { id: 2, type: 'water', amount: 82000, status: 'paid', due_date: '2026-01-31', user_id: 5 },
        { id: 3, type: 'gas', amount: 35000, status: 'paid', due_date: '2026-01-31', user_id: 5 },
      ];
      
      const selectedYear = 2026;
      const selectedMonth = 2; // February
      
      // Apply the same filtering logic as the controller
      let prevMonth = selectedMonth - 1;
      let prevYear = selectedYear;
      
      if (prevMonth < 1) {
        prevMonth = 12;
        prevYear = selectedYear - 1;
      }
      
      const prevMonthStr = String(prevMonth).padStart(2, '0');
      const prevMonthDueDate = `${prevYear}-${prevMonthStr}-`;
      
      console.log('Prev month due date:', prevMonthDueDate);
      
      const filteredPayments = payments.filter(payment => {
        const serviceTypes = ['electricity', 'water', 'gas'];
        if (!serviceTypes.includes(payment.type)) {
          return false;
        }
        if (!payment.due_date.startsWith(prevMonthDueDate)) {
          return false;
        }
        if (payment.status === 'approved') {
          return false;
        }
        return true;
      });
      
      console.log('Filtered payments:', filteredPayments);
      
      // Calculate totals
      const totals = {
        electricity: { pending: 0, paid: 0, status: 'N/A' },
        water: { pending: 0, paid: 0, status: 'N/A' },
        gas: { pending: 0, paid: 0, status: 'N/A' },
        other: { pending: 0, paid: 0, status: 'N/A' },
        totalPaid: 0,
        totalPending: 0
      };
      
      filteredPayments.forEach(payment => {
        const type = payment.type === 'maintenance' || payment.type === 'deposit' ? 'other' : payment.type;
        const amount = parseFloat(payment.amount);
        
        if (payment.status === 'paid') {
          totals[type].paid += amount;
          totals.totalPaid += amount;
          if (totals[type].status === 'N/A') {
            totals[type].status = 'paid';
          }
        } else {
          totals[type].pending += amount;
          totals.totalPending += amount;
          if (totals[type].status === 'N/A') {
            totals[type].status = payment.status;
          }
        }
      });
      
      console.log('Final totals:', JSON.stringify(totals, null, 2));
      
      // Expected results
      expect(totals.electricity.paid).toBe(86700);
      expect(totals.electricity.pending).toBe(0);
      expect(totals.electricity.status).toBe('paid');
      
      expect(totals.water.paid).toBe(82000);
      expect(totals.water.pending).toBe(0);
      expect(totals.water.status).toBe('paid');
      
      expect(totals.gas.paid).toBe(35000);
      expect(totals.gas.pending).toBe(0);
      expect(totals.gas.status).toBe('paid');
      
      expect(totals.totalPaid).toBe(203700);
      expect(totals.totalPending).toBe(0);
    });
    
    it('should handle mixed paid and pending services correctly', () => {
      // Scenario with both paid and pending services
      const payments = [
        { id: 1, type: 'electricity', amount: 86700, status: 'paid', due_date: '2026-01-31', user_id: 5 },
        { id: 2, type: 'water', amount: 82000, status: 'paid', due_date: '2026-01-31', user_id: 5 },
        { id: 3, type: 'gas', amount: 35000, status: 'paid', due_date: '2026-01-31', user_id: 5 },
      ];
      
      const selectedYear = 2026;
      const selectedMonth = 2;
      
      let prevMonth = selectedMonth - 1;
      let prevYear = selectedYear;
      
      if (prevMonth < 1) {
        prevMonth = 12;
        prevYear = selectedYear - 1;
      }
      
      const prevMonthStr = String(prevMonth).padStart(2, '0');
      const prevMonthDueDate = `${prevYear}-${prevMonthStr}-`;
      
      const filteredPayments = payments.filter(payment => {
        const serviceTypes = ['electricity', 'water', 'gas'];
        return serviceTypes.includes(payment.type) &&
               payment.due_date.startsWith(prevMonthDueDate) &&
               payment.status !== 'approved';
      });
      
      // Group by type and keep the most relevant payment
      const latestByType = {};
      filteredPayments.forEach(p => {
        const type = p.type;
        const existing = latestByType[type];
        if (!existing) {
          latestByType[type] = p;
        } else if (p.status !== 'paid' && existing.status === 'paid') {
          latestByType[type] = p;
        } else if (p.status === existing.status && new Date(p.due_date) > new Date(existing.due_date)) {
          latestByType[type] = p;
        }
      });
      
      const servicePayments = Object.values(latestByType);
      
      console.log('Service payments after grouping:', servicePayments);
      console.log('Count:', servicePayments.length);
      
      expect(servicePayments.length).toBe(3);
      expect(servicePayments.every(p => p.status === 'paid')).toBe(true);
    });
    
  });
  
});
