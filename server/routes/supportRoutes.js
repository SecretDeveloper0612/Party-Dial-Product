const express = require('express');
const router = express.Router();
const { ID, Query } = require('node-appwrite');
const { databases, DATABASE_ID } = require('../config/appwrite');

const SUPPORT_COLLECTION_ID = process.env.APPWRITE_SUPPORT_COLLECTION_ID || 'support-tickets';

// Create a new ticket
router.post('/', async (req, res) => {
    try {
        const { subject, category, description, vendorId } = req.body;
        
        const response = await databases.createDocument(
            DATABASE_ID, 
            SUPPORT_COLLECTION_ID, 
            ID.unique(),
            {
                subject,
                category,
                description,
                vendorId: vendorId || 'anonymous',
                status: 'Open',
                date: new Date().toISOString()
            }
        );
        
        res.json({ status: 'success', data: response });
    } catch (error) {
        console.error('Error creating ticket:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// Get tickets for a vendor
router.get('/vendor/:vendorId', async (req, res) => {
    try {
        const response = await databases.listDocuments(
            DATABASE_ID,
            SUPPORT_COLLECTION_ID,
            [
                Query.equal('vendorId', req.params.vendorId),
                Query.orderDesc('$createdAt'),
                Query.limit(500)
            ]
        );
        res.json({ status: 'success', data: response.documents });
    } catch (error) {
        console.error('Error fetching tickets:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// Get all tickets (for admin)
router.get('/all', async (req, res) => {
    try {
        const response = await databases.listDocuments(
            DATABASE_ID,
            SUPPORT_COLLECTION_ID,
            [Query.orderDesc('$createdAt'), Query.limit(500)]
        );
        res.json({ status: 'success', data: response.documents });
    } catch (error) {
        console.error('Error fetching all tickets:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

// Update ticket status (for admin)
router.patch('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const response = await databases.updateDocument(
            DATABASE_ID,
            SUPPORT_COLLECTION_ID,
            req.params.id,
            { status }
        );
        res.json({ status: 'success', data: response });
    } catch (error) {
        console.error('Error updating ticket:', error);
        res.status(500).json({ status: 'error', message: error.message });
    }
});

module.exports = router;
