// Keep this boundary until Malak defines the I-BE07 cache invalidation contract.
async function invalidateEvents() {
    console.warn(
        'Event cache invalidation is not connected: waiting for the I-BE07 cache contract.'
    );
}

module.exports = {
    invalidateEvents
};
