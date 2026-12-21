import { Hono } from 'hono';
import { ID, Query } from 'node-appwrite';
import { getAppwriteServices } from '../utils/appwrite';

const router = new Hono();

// Create a new support ticket
router.post('/', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const { subject, category, description, vendorId } = body;
    if (!subject || !description) {
      return c.json({ status: 'error', message: 'Subject and description are required.' }, 400);
    }

    const { databases, databaseId } = getAppwriteServices(c.env);
    const SUPPORT_COLLECTION_ID = c.env.APPWRITE_SUPPORT_COLLECTION_ID || 'support-tickets';

    const response = await databases.createDocument(
      databaseId,
      SUPPORT_COLLECTION_ID,
      ID.unique(),
      {
        subject: String(subject).trim(),
        category: String(category || 'General').trim(),
        description: String(description).trim(),
        vendorId: String(vendorId || 'anonymous').trim(),
        status: 'Open',
        date: new Date().toISOString(),
      }
    );

    return c.json({ status: 'success', data: response }, 201);
  } catch (error) {
    console.error('Error creating support ticket:', error);
    return c.json({ status: 'error', message: error.message }, 500);
  }
});

// Get tickets for a vendor
router.get('/vendor/:vendorId', async (c) => {
  try {
    const vendorId = c.req.param('vendorId');
    const { databases, databaseId } = getAppwriteServices(c.env);
    const SUPPORT_COLLECTION_ID = c.env.APPWRITE_SUPPORT_COLLECTION_ID || 'support-tickets';

    const response = await databases.listDocuments(databaseId, SUPPORT_COLLECTION_ID, [
      Query.equal('vendorId', vendorId),
      Query.orderDesc('$createdAt'),
      Query.limit(500),
    ]);
    return c.json({ status: 'success', data: response.documents }, 200);
  } catch (error) {
    console.error('Error fetching vendor support tickets:', error);
    return c.json({ status: 'error', message: error.message }, 500);
  }
});

// Get all tickets (for admin)
router.get('/all', async (c) => {
  try {
    const { databases, databaseId } = getAppwriteServices(c.env);
    const SUPPORT_COLLECTION_ID = c.env.APPWRITE_SUPPORT_COLLECTION_ID || 'support-tickets';

    const response = await databases.listDocuments(databaseId, SUPPORT_COLLECTION_ID, [
      Query.orderDesc('$createdAt'),
      Query.limit(500),
    ]);
    return c.json({ status: 'success', data: response.documents }, 200);
  } catch (error) {
    console.error('Error fetching all support tickets:', error);
    return c.json({ status: 'error', message: error.message }, 500);
  }
});

// Update ticket status (for admin)
router.patch('/:id/status', async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json().catch(() => ({}));
    const { status } = body;
    if (!status) {
      return c.json({ status: 'error', message: 'Status is required.' }, 400);
    }

    const { databases, databaseId } = getAppwriteServices(c.env);
    const SUPPORT_COLLECTION_ID = c.env.APPWRITE_SUPPORT_COLLECTION_ID || 'support-tickets';

    const response = await databases.updateDocument(databaseId, SUPPORT_COLLECTION_ID, id, {
      status,
    });
    return c.json({ status: 'success', data: response }, 200);
  } catch (error) {
    console.error('Error updating support ticket:', error);
    return c.json({ status: 'error', message: error.message }, 500);
  }
});

export default router;
