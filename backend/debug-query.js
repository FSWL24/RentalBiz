const fs = require('fs');
const { Sequelize } = require('sequelize');
const config = require('./config/config.json');

const log = (msg) => {
  console.log(msg);
  fs.appendFileSync('debug.log', msg + '\n');
};

const sequelize = new Sequelize(config.development);

async function checkPayments() {
  try {
    await sequelize.authenticate();
    log('Database connection established.');

    const contractId = 'fe47fe3b-cb75-4e96-9960-04b2e1e02d91';

    // Check all payments for this contract
    const [allPayments] = await sequelize.query(`
      SELECT * FROM payments
      WHERE contract_id = '${contractId}'
      AND type IN ('electricity', 'water', 'gas')
      ORDER BY due_date DESC
    `);
    log('All service payments (any status): ' + allPayments.length);
    allPayments.forEach(p => {
      log(`  id=${p.id}, type=${p.type}, amount=${p.amount}, status=${p.status}, due_date=${p.due_date}`);
    });

    // Check with status != 'approved'
    const [filteredPayments] = await sequelize.query(`
      SELECT * FROM payments
      WHERE contract_id = '${contractId}'
      AND type IN ('electricity', 'water', 'gas')
      AND status != 'approved'
      ORDER BY due_date DESC
    `);
    log('Service payments (status != approved): ' + filteredPayments.length);
    filteredPayments.forEach(p => {
      log(`  id=${p.id}, type=${p.type}, amount=${p.amount}, status=${p.status}, due_date=${p.due_date}`);
    });

    await sequelize.close();
    log('Done.');
  } catch (error) {
    log('Error: ' + error.message);
  }
}

checkPayments();
