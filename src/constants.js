// Shared constants. Keeping them in one file means the validation, the
// database queries and the stats all agree on the same list of statuses.
const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];

// Statuses that mean the company actually replied to you.
// Used to calculate the dashboard's "response rate".
const RESPONSE_STATUSES = ['Interview', 'Offer', 'Rejected'];

module.exports = { STATUSES, RESPONSE_STATUSES };
