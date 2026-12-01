/**
 * Pruebas e2e del Módulo III (RF16–RF20) y del dashboard: registro, login, perfil, pedido del
 * drive thru, entrega en ventanilla, calificación, indicadores y gastos de mercadeo.
 * Se corren solo si TEST_DATABASE_URL existe. Todo lo que crean empieza con "e2ed-" y se borra al final.
 */
import 'dotenv/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const TEST_DB_URL = process.env['TEST_DATABASE_URL'];
const STAFF_PASSWORD = 'E2e*Zarape26';
const PASSWORD = 'Brunch_2026$';
const NEW_PASSWORD = 'Zarape$2026a';
const P = 'e2ed-';
const PHOTO = '/photos/samples/dish.svg';
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());

const card = { number: '4242 4242 4242 4242', holderName: 'Ana López', expMonth: 12, expYear: 99, cvv: '123' };
const address = {
  streetAddress: 'Blvd. e2e 100',
  neighborhood: 'Centro',
  city: 'León',
  state: 'Guanajuato',
  postalCode: '37000',
};
const profile = {
  username: `${P}ana`,
  password: PASSWORD,
  firstName: 'Ana',
  lastName: 'López',
  phone: '4771234567',
  card,
  address,
};

describe.skipIf(!TEST_DB_URL)('Módulo III · Drive thru y dashboard (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: import('../src/prisma/prisma.service.js').PrismaService;
  let admin = '';
  let kitchen = '';
  let customer = '';
  let branchId = 0;
  let foodId = 0;
  let orderId = 0;
  let qrToken = '';

  const api = () => request(app.getHttpServer());
  const as = (token: string, method: 'get' | 'post' | 'patch' | 'delete', path: string) =>
    api()[method](`/api${path}`).set('Authorization', `Bearer ${token}`);
  const items = () => [{ type: 'FOOD', productId: foodId, quantity: 2 }];

  async function cleanUp(): Promise<void> {
    const name = { startsWith: P };
    const mine = { OR: [{ branch: { name } }, { customer: { username: name } }] };
    await prisma.payment.deleteMany({ where: { order: mine } });
    await prisma.order.deleteMany({ where: mine });
    await prisma.marketingExpense.deleteMany({ where: { campaign: name } });
    await prisma.paymentMethod.deleteMany({ where: { customer: { username: name } } });
    await prisma.customer.deleteMany({ where: { username: name } });
    await prisma.food.deleteMany({ where: { name } });
    await prisma.category.deleteMany({ where: { name } });
    await prisma.employee.deleteMany({ where: { username: name } });
    await prisma.branch.deleteMany({ where: { name } });
  }

  beforeAll(async () => {
    process.env['DATABASE_URL'] = TEST_DB_URL;
    process.env['JWT_SECRET'] ??= 'e2e-secret';

    const [{ AppModule }, { configureApp }, { PrismaService }] = await Promise.all([
      import('../src/app.module.js'),
      import('../src/configure-app.js'),
      import('../src/prisma/prisma.service.js'),
    ]);
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication<NestExpressApplication>({ logger: false });
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    await cleanUp();
    const passwordHash = await bcrypt.hash(STAFF_PASSWORD, 4);
    await prisma.employee.create({ data: { username: `${P}admin`, role: 'ADMIN', passwordHash } });
    await prisma.employee.create({ data: { username: `${P}kitchen`, role: 'KITCHEN', passwordHash } });
    const login = async (username: string) =>
      (await api().post('/api/auth/login').send({ username, password: STAFF_PASSWORD })).body.token as string;
    admin = await login(`${P}admin`);
    kitchen = await login(`${P}kitchen`);

    branchId = (
      await prisma.branch.create({
        data: {
          name: `${P}Norte`,
          address: 'Calle e2e 2, León, Gto.',
          latitude: 21.15,
          longitude: -101.7,
          photoUrl: PHOTO,
          url: 'https://elzarape.example/e2ed',
          hours: 'Diario, 7:00 a 15:00',
        },
      })
    ).id;
    const category = await prisma.category.create({ data: { name: `${P}Platillos`, type: 'FOOD' } });
    foodId = (
      await prisma.food.create({
        data: { name: `${P}Chilaquiles`, description: 'Prueba e2e', photoUrl: PHOTO, price: 95, categoryId: category.id },
      })
    ).id;
  });

  afterAll(async () => {
    await cleanUp();
    await app.close();
  });

  describe('RF17 · registro', () => {
    it('rechaza contraseña débil, tarjeta mal escrita, teléfono y código postal inválidos', async () => {
      const register = (body: object) => api().post('/api/customers').send({ ...profile, ...body });
      const weak = await register({ password: 'abc' }).expect(400);
      expect(weak.body.message).toContain('La contraseña lleva: 12 caracteres.');
      await register({ password: '1runch_2026$' }).expect(400);
      await register({ card: { ...card, number: '4242 4242 4242 4241' } }).expect(400);
      await register({ phone: '477' }).expect(400);
      await register({ address: { ...address, postalCode: '37' } }).expect(400);
      await register({ id: 99 }).expect(400);
    });

    it('registra y entra de una vez; de la tarjeta solo queda titular, marca, últimos 4 y vencimiento', async () => {
      const { body } = await api().post('/api/customers').send(profile).expect(201);
      customer = body.token;
      expect(body.customer).toMatchObject({ username: profile.username, firstName: 'Ana', phone: '4771234567' });
      expect(body.customer.paymentMethod).toEqual({
        holderName: 'Ana López',
        brand: 'VISA',
        last4: '4242',
        expMonth: 12,
        expYear: 2099,
        ...address,
      });
      const stored = JSON.stringify(await prisma.customer.findUnique({ where: { username: profile.username }, include: { paymentMethod: true } }));
      expect(stored).not.toContain('4242424242424242');
      expect(stored).not.toContain(PASSWORD);
    });

    it('no repite nombre de usuario', async () => {
      const { body } = await api().post('/api/customers').send(profile).expect(409);
      expect(body.message).toBe('Ese usuario ya está ocupado. Prueba con otro.');
    });
  });

  describe('RF16 · login y sesiones separadas', () => {
    it('datos incorrectos: "Usuario o contraseña incorrectos."', async () => {
      const { body } = await api().post('/api/customers/login').send({ username: profile.username, password: 'x' }).expect(401);
      expect(body.message).toBe('Usuario o contraseña incorrectos.');
      await api().post('/api/customers/login').send({ username: `${P}nadie`, password: PASSWORD }).expect(401);
    });

    it('datos correctos: token y perfil', async () => {
      const { body } = await api().post('/api/customers/login').send({ username: profile.username, password: PASSWORD }).expect(200);
      expect(body.customer.firstName).toBe('Ana');
      expect(body.token).toBeTruthy();
    });

    it('el cliente no entra a rutas de empleados, ni el empleado a las del cliente', async () => {
      await as(customer, 'get', '/orders').expect(403);
      await as(customer, 'get', '/auth/me').expect(403);
      await as(customer, 'get', '/branches').expect(403);
      await as(customer, 'get', '/dashboard').expect(403);
      await as(admin, 'get', '/customers/me').expect(403);
      await as(kitchen, 'get', '/orders/mine').expect(403);
      await api().get('/api/customers/me').expect(401);
    });
  });

  describe('RF17 · perfil', () => {
    it('se modifica todo excepto el ID', async () => {
      await as(customer, 'patch', '/customers/me').send({ id: 1 }).expect(400);
      const { body } = await as(customer, 'patch', '/customers/me')
        .send({ phone: '4779876543', address: { ...address, neighborhood: 'San Juan' }, card: { ...card, number: '5555 5555 5555 4444' } })
        .expect(200);
      expect(body.phone).toBe('4779876543');
      expect(body.paymentMethod).toMatchObject({ neighborhood: 'San Juan', brand: 'MASTERCARD', last4: '4444' });
      expect((await as(customer, 'get', '/customers/me').expect(200)).body.phone).toBe('4779876543');
    });

    it('recordar contraseña: pide usuario, teléfono y últimos 4 de la tarjeta', async () => {
      const recover = (body: object) =>
        api().post('/api/customers/password-recovery').send({ username: profile.username, phone: '4779876543', last4: '4444', newPassword: NEW_PASSWORD, ...body });
      await recover({ last4: '0000' }).expect(401);
      await recover({ newPassword: 'corta' }).expect(400);
      await recover({}).expect(200);
      await api().post('/api/customers/login').send({ username: profile.username, password: PASSWORD }).expect(401);
      await api().post('/api/customers/login').send({ username: profile.username, password: NEW_PASSWORD }).expect(200);
    });
  });

  describe('RF19 · ordenar', () => {
    it('las sucursales públicas traen coordenadas para ordenar por cercanía', async () => {
      const { body } = await api().get('/api/menu/branches').expect(200);
      const mine = body.find((branch: { id: number }) => branch.id === branchId);
      expect(mine).toMatchObject({ latitude: 21.15, longitude: -101.7 });
    });

    it('pide sesión de cliente y CVV o tarjeta', async () => {
      await api().post('/api/orders/drive-thru').send({ branchId, items: items(), cvv: '123' }).expect(401);
      await as(customer, 'post', '/orders/drive-thru').send({ branchId, items: items() }).expect(400);
      await as(customer, 'post', '/orders/drive-thru').send({ branchId, items: [], cvv: '123' }).expect(400);
    });

    it('con la tarjeta guardada: queda PAID, canal DRIVE_THRU, con turno y QR', async () => {
      const { body } = await as(customer, 'post', '/orders/drive-thru').send({ branchId, items: items(), cvv: '123' }).expect(201);
      expect(body.payment).toMatchObject({ status: 'APPROVED', last4: '4444', brand: 'MASTERCARD' });
      expect(body.order).toMatchObject({ status: 'PAID', channel: 'DRIVE_THRU', total: 190, ticketNumber: 1, customerName: 'Ana López' });
      expect(body.order.branch.name).toBe(`${P}Norte`);
      orderId = body.order.id;
      qrToken = body.order.qrToken;
    });

    it('con otra tarjeta rechazada: la comanda queda PENDING y no aparece en sus pedidos', async () => {
      const declined = { ...card, number: '4000 0000 0000 0002' };
      const { body } = await as(customer, 'post', '/orders/drive-thru').send({ branchId, items: items(), card: declined }).expect(201);
      expect(body.payment.status).toBe('DECLINED');
      expect(body.order.status).toBe('PENDING');
    });
  });

  describe('RF20 · revisar pedido y entrega en ventanilla', () => {
    it('sus pedidos: solo los pagados, con detalle y token del QR', async () => {
      const { body } = await as(customer, 'get', '/orders/mine').expect(200);
      expect(body).toHaveLength(1);
      expect(body[0]).toMatchObject({ id: orderId, qrToken, rating: null });
      expect(body[0].items[0]).toMatchObject({ name: `${P}Chilaquiles`, quantity: 2, lineTotal: 190 });
    });

    it('no se califica antes de recoger', async () => {
      await as(customer, 'post', `/orders/mine/${orderId}/rating`).send({ stars: 5 }).expect(409);
    });

    it('en ventanilla se lee el QR y la comanda queda entregada', async () => {
      const change = (status: string) => as(kitchen, 'patch', `/orders/${orderId}/status`).send({ status });
      await change('IN_KITCHEN').expect(200);
      await change('READY').expect(200);
      const read = await api().get(`/api/orders/by-token/${qrToken}`).expect(200);
      expect(read.body).toMatchObject({ id: orderId, status: 'READY', customerName: 'Ana López' });
      expect((await change('DELIVERED').expect(200)).body.status).toBe('DELIVERED');
    });

    it('ya entregado se califica de 1 a 5; se puede cambiar', async () => {
      const rate = (body: object) => as(customer, 'post', `/orders/mine/${orderId}/rating`).send(body);
      await rate({ stars: 6 }).expect(400);
      await as(customer, 'post', '/orders/mine/999999999/rating').send({ stars: 5 }).expect(404);
      expect((await rate({ stars: 4, comment: 'Rápido' }).expect(200)).body.rating).toEqual({ stars: 4, comment: 'Rápido' });
      expect((await rate({ stars: 5 }).expect(200)).body.rating).toEqual({ stars: 5, comment: null });
    });
  });

  describe('Dashboard', () => {
    it('solo ADMIN', async () => {
      await api().get('/api/dashboard').expect(401);
      await as(kitchen, 'get', '/dashboard').expect(403);
      await as(kitchen, 'get', '/marketing-expenses').expect(403);
    });

    it('gastos de mercadeo: alta, cambio, búsqueda y baja', async () => {
      const expense = { campaign: `${P}Combo de la semana`, channel: 'Redes sociales', amount: 100, startDate: TODAY, endDate: TODAY, branchId };
      await as(admin, 'post', '/marketing-expenses').send({ ...expense, endDate: '2020-01-01' }).expect(400);
      const created = (await as(admin, 'post', '/marketing-expenses').send(expense).expect(201)).body;
      expect(created).toMatchObject({ campaign: expense.campaign, amount: 100, startDate: TODAY, branchName: `${P}Norte` });
      const updated = (await as(admin, 'patch', `/marketing-expenses/${created.id}`).send({ amount: 95 }).expect(200)).body;
      expect(updated.amount).toBe(95);
      const found = (await as(admin, 'get', `/marketing-expenses?text=${P}Combo`).expect(200)).body;
      expect(found.map((x: { id: number }) => x.id)).toEqual([created.id]);
    });

    it('indicadores del periodo por sucursal', async () => {
      const { body } = await as(admin, 'get', `/dashboard?branchId=${branchId}&from=${TODAY}&to=${TODAY}`).expect(200);
      expect(body.sales).toEqual({ total: 190, orders: 1, averageTicket: 190 });
      expect(body.byBranch).toEqual([{ branchId, name: `${P}Norte`, total: 190, orders: 1 }]);
      expect(body.byChannel).toEqual([{ channel: 'DRIVE_THRU', total: 190, orders: 1 }]);
      expect(body.byDay).toEqual([{ day: TODAY, total: 190, orders: 1 }]);
      expect(body.byHour).toHaveLength(1);
      expect(body.topProducts).toEqual([{ type: 'FOOD', name: `${P}Chilaquiles`, quantity: 2, total: 190 }]);
      expect(body.byStatus).toEqual(
        expect.arrayContaining([
          { status: 'DELIVERED', count: 1 },
          { status: 'PENDING', count: 1 },
        ]),
      );
      expect(body.operation.prepMinutes).toBeGreaterThanOrEqual(0);
      expect(body.customers.newInPeriod).toBeGreaterThanOrEqual(1);
      // Las campañas sin sucursal (de la BD local) también cuentan: se compara contra el gasto que regresa
      const { spend } = body.marketing;
      expect(spend).toBeGreaterThanOrEqual(95);
      expect(body.marketing.roi).toBe(Math.round(((190 - spend) / spend) * 100) / 100);
      expect(body.satisfaction).toEqual({ average: 5, count: 1 });
      await as(admin, 'get', '/dashboard?from=2026-12-01&to=2026-01-01').expect(400);
    });

    it('un gasto se borra', async () => {
      const [expense] = (await as(admin, 'get', `/marketing-expenses?text=${P}Combo`).expect(200)).body;
      expect((await as(admin, 'delete', `/marketing-expenses/${expense.id}`).expect(200)).body.action).toBe('DELETED');
    });
  });

  describe('RDF1702 · baja del cliente', () => {
    it('el perfil no se borra: pasa a INACTIVE y ya no entra', async () => {
      await as(customer, 'delete', '/customers/me').expect(200);
      const row = await prisma.customer.findUnique({ where: { username: profile.username } });
      expect(row?.status).toBe('INACTIVE');
      await as(customer, 'get', '/customers/me').expect(401);
      await api().post('/api/customers/login').send({ username: profile.username, password: NEW_PASSWORD }).expect(401);
    });
  });
});
