const Hostel = require('../models/Hostel');

// @desc    Get hostel settings / info
// @route   GET /api/hostel/info
// @access  Public / Private
exports.getHostelInfo = async (req, res, next) => {
  try {
    let hostel = await Hostel.findOne();

    // Agar pehli martaba hai to default settings create kar de
    if (!hostel) {
      hostel = await Hostel.create({});
    }

    res.status(200).json({
      success: true,
      data: hostel
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update hostel settings / info
// @route   PUT /api/hostel/info
// @access  Private (Admin)
exports.updateHostelInfo = async (req, res, next) => {
  try {
    let hostel = await Hostel.findOne();

    if (!hostel) {
      hostel = new Hostel();
    }

    // Frontend fields mapping (accepts both camelCase and UI standard keys)
    const {
      name,
      hostelName,
      tagline,
      officialTagline,
      contactPhone,
      officialContactPhone,
      emergencyContact,
      emergencyHelpContact,
      curfewTime,
      curfewClosingTime,
      officialEmail,
      address,
      hostelCampusAddress,
      messSchedule,
      messDiningSchedule
    } = req.body;

    if (name || hostelName) hostel.name = name || hostelName;
    if (tagline || officialTagline) hostel.tagline = tagline || officialTagline;
    if (contactPhone || officialContactPhone) hostel.contactPhone = contactPhone || officialContactPhone;
    if (emergencyContact || emergencyHelpContact) hostel.emergencyContact = emergencyContact || emergencyHelpContact;
    if (curfewTime || curfewClosingTime) hostel.curfewTime = curfewTime || curfewClosingTime;
    if (officialEmail) hostel.officialEmail = officialEmail;
    if (address || hostelCampusAddress) hostel.address = address || hostelCampusAddress;
    if (messSchedule || messDiningSchedule) hostel.messSchedule = messSchedule || messDiningSchedule;

    await hostel.save();

    res.status(200).json({
      success: true,
      message: 'Hostel settings updated successfully',
      data: hostel
    });
  } catch (error) {
    next(error);
  }
};
