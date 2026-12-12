const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const authController = require('../controllers/authController');
const profileController = require('../controllers/profileController');
const propertyController = require('../controllers/propertyController');
const messageController = require('../controllers/messageController');
const favoriteController = require('../controllers/favoriteController');
const reportController = require('../controllers/reportController');
const User = require('../models/User');
const Property = require('../models/Property');

function mockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

test('registerOrLogin rejects role="host" privilege escalation', async () => {
  const origFindOne = User.findOne;
  const origDeleteMany = User.deleteMany;
  User.findOne = async () => null;
  User.deleteMany = async () => ({ deletedCount: 0 });

  try {
    const req = {
      body: {
        firstName: 'Test',
        lastName: 'User',
        email: 'attacker@example.com',
        phone: '+919999999999',
        role: 'host',
      },
    };
    const res = mockRes();
    let nextErr = null;
    await authController.registerOrLogin(req, res, (e) => { nextErr = e; });
    assert.equal(nextErr, null);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
  } finally {
    User.findOne = origFindOne;
    User.deleteMany = origDeleteMany;
  }
});

test('setRoleAndCompleteGoogle rejects role="host" escalation', async () => {
  const req = {
    body: { role: 'host' },
    user: { _id: new mongoose.Types.ObjectId(), role: 'buyer', name: 'Buyer' },
    headers: {},
    socket: {},
  };
  const res = mockRes();
  await authController.setRoleAndCompleteGoogle(req, res, () => {});
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.success, false);
});

test('completeProfile rejects role="host" escalation for non-host users', async () => {
  const origFindById = User.findById;
  const origFindOne = User.findOne;
  const fakeUserId = new mongoose.Types.ObjectId();
  User.findById = async () => ({ _id: fakeUserId, role: 'buyer' });
  User.findOne = async () => null;

  try {
    const req = {
      user: { id: fakeUserId.toString() },
      body: {
        firstName: 'Alice',
        lastName: 'Buyer',
        username: 'alice_buyer',
        role: 'host',
      },
    };
    const res = mockRes();
    await profileController.completeProfile(req, res, () => {});
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.success, false);
  } finally {
    User.findById = origFindById;
    User.findOne = origFindOne;
  }
});

test('createProperty ignores mass-assigned postedBy, views, and averageRating', async () => {
  const origCreate = Property.create;
  let capturedPayload = null;
  Property.create = async (data) => {
    capturedPayload = data;
    return data;
  };

  try {
    const realUserId = new mongoose.Types.ObjectId().toString();
    const attackerId = new mongoose.Types.ObjectId().toString();
    const req = {
      user: { id: realUserId },
      body: {
        title: '2 BHK Flat',
        description: 'Nice flat',
        price: 5000000,
        type: 'sale',
        propertyType: 'Flat',
        area: 1200,
        location: 'Vadodara',
        postedBy: attackerId,
        views: 99999,
        averageRating: 5,
        ratings: [{ rating: 5 }],
      },
    };
    const res = mockRes();
    await propertyController.createProperty(req, res, () => {});
    assert.equal(res.statusCode, 201);
    assert.equal(capturedPayload.postedBy, realUserId);
    assert.equal(capturedPayload.views, undefined);
    assert.equal(capturedPayload.averageRating, undefined);
    assert.equal(capturedPayload.ratings, undefined);
  } finally {
    Property.create = origCreate;
  }
});

test('controllers reject invalid ObjectIds and empty payloads with 400', async () => {
  const res1 = mockRes();
  await propertyController.getPropertyById({ params: { id: 'not-an-id' } }, res1, () => {});
  assert.equal(res1.statusCode, 400);

  const res2 = mockRes();
  await favoriteController.toggleFavorite({ params: { propertyId: 'bad' }, user: { id: '123' } }, res2, () => {});
  assert.equal(res2.statusCode, 400);

  const res3 = mockRes();
  await messageController.sendMessage({ params: {}, user: { id: '123' }, body: { to: 'bad', text: 'hi' } }, res3, () => {});
  assert.equal(res3.statusCode, 400);

  const res4 = mockRes();
  await reportController.submitReport({ user: { _id: '123' }, body: { reportedUser: 'bad', reason: '' } }, res4, () => {});
  assert.equal(res4.statusCode, 400);
});

test('switchRole rejects host target and requires Agent Terms for buyer -> agent', async () => {
  const origFindById = User.findById;
  const fakeId = new mongoose.Types.ObjectId();
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret';

  const mockUser = {
    _id: fakeId,
    name: 'Buyer User',
    email: 'buyer@example.com',
    phone: '+919999999999',
    role: 'buyer',
    save: async () => {},
  };
  User.findById = async () => mockUser;

  try {
    const resHost = mockRes();
    await profileController.switchRole({ user: { id: fakeId.toString() }, body: { targetRole: 'host', acceptAgentTerms: true }, headers: {}, socket: {} }, resHost, () => {});
    assert.equal(resHost.statusCode, 400);

    const resNoTerms = mockRes();
    await profileController.switchRole({ user: { id: fakeId.toString() }, body: { targetRole: 'agent', acceptAgentTerms: false }, headers: {}, socket: {} }, resNoTerms, () => {});
    assert.equal(resNoTerms.statusCode, 400);

    const resAgent = mockRes();
    await profileController.switchRole({ user: { id: fakeId.toString() }, body: { targetRole: 'agent', acceptAgentTerms: true }, headers: {}, socket: {} }, resAgent, () => {});
    assert.equal(resAgent.statusCode, 200);
    assert.equal(mockUser.role, 'agent');
    assert.equal(mockUser.agentTermsAccepted.status, true);

    const resBuyer = mockRes();
    await profileController.switchRole({ user: { id: fakeId.toString() }, body: { targetRole: 'buyer' }, headers: {}, socket: {} }, resBuyer, () => {});
    assert.equal(resBuyer.statusCode, 200);
    assert.equal(mockUser.role, 'buyer');
  } finally {
    User.findById = origFindById;
  }
});

test('getConversations skips messages where from or to user was deleted (null)', async () => {
  const Message = require('../models/Message');
  const origFind = Message.find;
  const userId = new mongoose.Types.ObjectId().toString();
  const validOtherId = new mongoose.Types.ObjectId();

  const mockMessages = [
    { from: null, to: { _id: userId }, property: null, read: false },
    { from: { _id: userId }, to: null, property: null, read: false },
    {
      from: { _id: validOtherId, toObject: () => ({ _id: validOtherId, name: 'Agent' }) },
      to: { _id: userId },
      property: null,
      read: false,
    },
  ];

  Message.find = () => ({
    sort: () => ({
      populate: () => ({
        populate: () => ({
          populate: async () => mockMessages,
        }),
      }),
    }),
  });

  try {
    const res = mockRes();
    let nextErr = null;
    await messageController.getConversations({ user: { id: userId } }, res, (e) => { nextErr = e; });
    assert.equal(nextErr, null);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.data.length, 1);
  } finally {
    Message.find = origFind;
  }
});

test('Mongoose 9 hooks work without next() callback error on User and Property', async () => {
  const p = new Property({
    description: 'Nice 2 BHK',
    price: 5000000,
    type: 'sale',
    propertyType: 'Flat',
    bedrooms: 2,
    area: 1100,
    location: 'Vadodara',
    postedBy: new mongoose.Types.ObjectId(),
  });
  await p.validate();
  assert.ok(p.title.includes('2 BHK Flat in Vadodara'));
  assert.ok(p.slug.startsWith('2-bhk-flat-in-vadodara-'));

  const u = new User({
    name: 'Hook Test',
    email: 'hooktest@example.com',
    password: 'password123',
  });
  await User.schema.s.hooks.execPre('save', u);
  assert.ok(u.password.startsWith('$2'));
});
