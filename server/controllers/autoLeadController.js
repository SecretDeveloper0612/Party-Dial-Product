const autoLeadEngine = require('../services/autoLeadEngine');
const store = require('../utils/leadAutoDistStore');

exports.getAutoOverview = async (req, res) => {
    try {
        const eventCategory = req.query.eventCategory || 'BY_CATEGORY';
        const city = req.query.city || '';
        const matrixData = await autoLeadEngine.buildCityCategorySetsMatrix({ eventCategory, city });
        const batches = store.getAllBatches();
        return res.status(200).json({
            status: 'success',
            data: {
                policy: matrixData.policy,
                totalVenuesScanned: matrixData.totalVenuesScanned,
                allCities: matrixData.allCitiesSummary || [],
                categoryBuckets: matrixData.categoryBuckets,
                matrix: matrixData.matrix,
                telemetry: matrixData.telemetry,
                venueControls: store.getAllVenueControls(),
                batches
            }
        });
    } catch (error) {
        console.error('[AutoLeadController] getAutoOverview error:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.savePolicy = async (req, res) => {
    try {
        const updated = store.updatePolicy(req.body || {});
        return res.status(200).json({
            status: 'success',
            message: 'Auto lead distribution policy saved',
            data: updated
        });
    } catch (error) {
        console.error('[AutoLeadController] savePolicy error:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.saveVenueControl = async (req, res) => {
    try {
        const { venueId } = req.params;
        if (!venueId) {
            return res.status(400).json({ status: 'error', message: 'venueId is required' });
        }
        const updated = store.updateVenueControls(venueId, req.body || {});
        return res.status(200).json({
            status: 'success',
            message: 'Venue distribution controls updated',
            data: updated
        });
    } catch (error) {
        console.error('[AutoLeadController] saveVenueControl error:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.saveVenuePhone = async (req, res) => {
    try {
        const { venueId } = req.params;
        const { phone } = req.body || {};
        const clean = String(phone || '').replace(/[^\d+]/g, '').trim();
        if (!venueId || clean.replace(/\D/g, '').length < 10) {
            return res.status(400).json({ status: 'error', message: 'Valid 10-digit phone number is required' });
        }
        const updatedControl = store.updateVenueControls(venueId, { phoneOverride: clean });
        try {
            const { databases, DATABASE_ID, VENUES_COLLECTION_ID } = require('../config/appwrite');
            await databases.updateDocument(DATABASE_ID, VENUES_COLLECTION_ID, venueId, { contactNumber: clean });
        } catch (dbErr) {
            console.warn('[AutoLeadController] Appwrite contactNumber sync notice:', dbErr.message);
        }
        return res.status(200).json({
            status: 'success',
            message: `Saved working phone (${clean}) for venue.`,
            data: updatedControl
        });
    } catch (error) {
        console.error('[AutoLeadController] saveVenuePhone error:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.simulateSets = async (req, res) => {
    try {
        const result = await autoLeadEngine.simulateInquirySets(req.body || {});
        return res.status(200).json({
            status: 'success',
            data: result
        });
    } catch (error) {
        console.error('[AutoLeadController] simulateSets error:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.dispatchLead = async (req, res) => {
    try {
        const { name, phone, eventType } = req.body || {};
        if (!name || !phone || !eventType) {
            return res.status(400).json({ status: 'error', message: 'name, phone, and eventType are required' });
        }
        const result = await autoLeadEngine.dispatchAutoLeadBatch(req.body);
        return res.status(result.status === 'success' ? 201 : 200).json({
            status: 'success',
            message: result.message,
            data: result
        });
    } catch (error) {
        console.error('[AutoLeadController] dispatchLead error:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.releaseBatchNextSet = async (req, res) => {
    try {
        const { batchId } = req.params;
        const result = await autoLeadEngine.releaseNextSet(batchId, 'ADMIN_MANUAL_RELEASE');
        return res.status(200).json({
            status: 'success',
            message: result.released
                ? `Released Set ${result.setNumber} (${result.deliveredCount} venues)`
                : result.reason,
            data: result
        });
    } catch (error) {
        console.error('[AutoLeadController] releaseBatchNextSet error:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.closeBatch = async (req, res) => {
    try {
        const { batchId } = req.params;
        const { reason = 'CLOSED_BOOKED', note = '' } = req.body || {};
        const updated = await autoLeadEngine.closeBatchManually(batchId, reason, note);
        return res.status(200).json({
            status: 'success',
            message: `Batch ${batchId} closed as ${updated.status}`,
            data: updated
        });
    } catch (error) {
        console.error('[AutoLeadController] closeBatch error:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.triggerDueReleases = async (req, res) => {
    try {
        const summary = await autoLeadEngine.processDueBatchReleases();
        return res.status(200).json({
            status: 'success',
            message: `Checked ${summary.checked} active batch(es): released Set 2 (${summary.releasedSet2}), Set 3 (${summary.releasedSet3})`,
            data: summary
        });
    } catch (error) {
        console.error('[AutoLeadController] triggerDueReleases error:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.trackEngagement = async (req, res) => {
    try {
        const { appwriteLeadId, batchId, venueId, actionType } = req.body || {};
        const result = await autoLeadEngine.recordLeadEngagement({
            appwriteLeadId,
            batchId,
            venueId,
            actionType
        });
        return res.status(200).json({
            status: 'success',
            data: result
        });
    } catch (error) {
        console.error('[AutoLeadController] trackEngagement error:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};
