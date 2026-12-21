import { Hono } from 'hono';

const router = new Hono();

router.get('/', (c) => c.json({ status: 'success', message: 'AI route active' }));

router.post('/suggest', async (c) => {
  return c.json({
    suggestedProperty: 'Grand Imperial Resort',
    amenities: ['Valet Parking', 'WIFI', 'AC', 'Catering Service', 'DJ Sound', 'Decor'],
    recommendedDiscount: 15,
    description:
      'A premium luxury venue located in the heart of the city, perfectly suited for grand celebrations. With a capacity of up to 1000 guests, it offers state-of-the-art facilities and impeccable service to make your event unforgettable.',
  }, 200);
});

export default router;
