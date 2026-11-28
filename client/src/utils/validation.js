/**
 * @module ValidationUtils
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Client-side inline per-field validators for Auth, Equipment, Exchange Contract, Bid, and Resume forms.
 */

export function validateAuthForm(mode, form) {
  const errors = {};
  if (mode === 'register') {
    if (!form.name || form.name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }
  }
  if (!form.email || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!form.password || form.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  if (mode === 'register' && !['operator', 'buyer', 'technician'].includes(form.role)) {
    errors.role = 'Select a valid role.';
  }
  return errors;
}

export function validateEquipmentForm(form) {
  const errors = {};
  if (!form.title || form.title.trim().length < 3) {
    errors.title = 'Equipment title must be at least 3 characters.';
  }
  if (!form.startingBid || Number(form.startingBid) < 50) {
    errors.startingBid = 'Starting bid must be at least $50.';
  }
  if (!form.unitsAvailable || Number(form.unitsAvailable) < 1 || Number(form.unitsAvailable) > 1000) {
    errors.unitsAvailable = 'Units available must be between 1 and 1000.';
  }
  if (!form.belowNewPct || Number(form.belowNewPct) < 1 || Number(form.belowNewPct) > 95) {
    errors.belowNewPct = 'Discount must be between 1% and 95%.';
  }
  if (!form.location || !form.location.trim()) {
    errors.location = 'Warehouse location is required.';
  }
  if (!form.seller || !form.seller.trim()) {
    errors.seller = 'Organization / seller name is required.';
  }
  if (!form.specs || !String(form.specs).trim()) {
    errors.specs = 'Provide at least one technical specification.';
  }
  return errors;
}

export function validateExchangeForm(form) {
  const errors = {};
  if (!form.name || form.name.trim().length < 2) {
    errors.name = 'Facility name must be at least 2 characters.';
  }
  if (!form.type || !form.type.trim()) {
    errors.type = 'Facility type is required.';
  }
  if (!form.city || !form.city.trim()) {
    errors.city = 'City / jurisdiction is required.';
  }
  if (!form.heatDemandMW || Number(form.heatDemandMW) < 0.05 || Number(form.heatDemandMW) > 50) {
    errors.heatDemandMW = 'Heat demand must be between 0.05 and 50 MW.';
  }
  if (!form.inletC || Number(form.inletC) < 20 || Number(form.inletC) > 120) {
    errors.inletC = 'Inlet temperature must be between 20°C and 120°C.';
  }
  if (!form.offtakeRatePerMWh || Number(form.offtakeRatePerMWh) < 1 || Number(form.offtakeRatePerMWh) > 500) {
    errors.offtakeRatePerMWh = 'Offtake rate must be between $1 and $500/MWh.';
  }
  if (!form.pipeCorridor || !form.pipeCorridor.trim()) {
    errors.pipeCorridor = 'Pipe corridor specification is required.';
  }
  return errors;
}

export function validateBidForm({ bidAmount, minAcceptableBid, quantity, unitsAvailable }) {
  const errors = {};
  if (!bidAmount || Number.isNaN(Number(bidAmount)) || Number(bidAmount) < minAcceptableBid) {
    errors.bidAmount = `Minimum acceptable bid is $${Number(minAcceptableBid).toLocaleString()}.`;
  }
  if (!quantity || Number(quantity) < 1 || Number(quantity) > Number(unitsAvailable || 1)) {
    errors.quantity = `Quantity must be between 1 and ${unitsAvailable || 1}.`;
  }
  return errors;
}

export function validateResumeForm({ fileName, resumeText }) {
  const errors = {};
  if (!fileName || !fileName.trim()) {
    errors.fileName = 'Choose a resume file or provide a document name.';
  }
  if (!resumeText || resumeText.trim().length < 15) {
    errors.resumeText = 'Paste at least 15 characters of resume text or upload a .txt/.pdf file.';
  }
  return errors;
}
