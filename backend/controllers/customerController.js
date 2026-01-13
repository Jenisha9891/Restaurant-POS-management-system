const Table = require('../models/table');
const MenuItem = require('../models/menuItem');
const Reservation = require('../models/reservation');

// Get all available tables
exports.getTables = async (req, res) => {
  try {
    const { date, time, capacity } = req.query;
    
    let query = { status: { $in: ['available', 'reserved'] } };
    
    if (capacity) {
      query.capacity = { $gte: parseInt(capacity) };
    }

    const tables = await Table.find(query).sort({ tableNumber: 1 });

    // If date and time provided, filter out reserved tables
    if (date && time) {
      const reservedTables = await Reservation.find({
        date: new Date(date),
        time: time,
        status: { $in: ['pending', 'confirmed'] }
      }).select('table');

      const reservedTableIds = reservedTables.map(r => r.table.toString());
      const availableTables = tables.filter(
        t => !reservedTableIds.includes(t._id.toString())
      );

      return res.json({
        success: true,
        tables: availableTables
      });
    }

    res.json({
      success: true,
      tables
    });
  } catch (error) {
    console.error('Get tables error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tables',
      error: error.message
    });
  }
};

// Get menu items
exports.getMenu = async (req, res) => {
  try {
    const { category } = req.query;
    
    let query = { isAvailable: true };
    
    if (category) {
      query.category = category;
    }

    const menuItems = await MenuItem.find(query).sort({ category: 1, name: 1 });

    res.json({
      success: true,
      menuItems
    });
  } catch (error) {
    console.error('Get menu error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch menu',
      error: error.message
    });
  }
};

// Create reservation
exports.createReservation = async (req, res) => {
  try {
    const { 
      tableId, 
      date, 
      time, 
      numberOfGuests, 
      duration,
      specialRequests,
      foodItems 
    } = req.body;

    // Check if table exists
    const table = await Table.findById(tableId);
    if (!table) {
      return res.status(404).json({
        success: false,
        message: 'Table not found'
      });
    }

    // Check if table is already reserved for that time
    const existingReservation = await Reservation.findOne({
      table: tableId,
      date: new Date(date),
      time: time,
      status: { $in: ['pending', 'confirmed'] }
    });

    if (existingReservation) {
      return res.status(400).json({
        success: false,
        message: 'Table is already reserved for this time'
      });
    }

    // Calculate total amount
    let totalAmount = table.pricePerHour * (duration || 2);

    // Add food items cost
    if (foodItems && foodItems.length > 0) {
      for (let item of foodItems) {
        const menuItem = await MenuItem.findById(item.item);
        if (menuItem) {
          totalAmount += menuItem.price * item.quantity;
        }
      }
    }

    // Create reservation
    const reservation = new Reservation({
      customer: req.user.id,
      table: tableId,
      date: new Date(date),
      time,
      numberOfGuests,
      duration: duration || 2,
      specialRequests: specialRequests || '',
      foodItems: foodItems || [],
      totalAmount
    });

    await reservation.save();

    await reservation.populate([
      { path: 'table' },
      { path: 'foodItems.item' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Reservation created successfully',
      reservation
    });
  } catch (error) {
    console.error('Create reservation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create reservation',
      error: error.message
    });
  }
};

// Get user's reservations
exports.getMyReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find({ customer: req.user.id })
      .populate('table')
      .populate('foodItems.item')
      .sort({ date: -1, time: -1 });

    res.json({
      success: true,
      reservations
    });
  } catch (error) {
    console.error('Get reservations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch reservations',
      error: error.message
    });
  }
};

// Cancel reservation
exports.cancelReservation = async (req, res) => {
  try {
    const reservation = await Reservation.findOne({
      _id: req.params.id,
      customer: req.user.id
    });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found'
      });
    }

    if (reservation.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Reservation is already cancelled'
      });
    }

    reservation.status = 'cancelled';
    await reservation.save();

    res.json({
      success: true,
      message: 'Reservation cancelled successfully',
      reservation
    });
  } catch (error) {
    console.error('Cancel reservation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel reservation',
      error: error.message
    });
  }
};