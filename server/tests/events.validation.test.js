const assert = require('node:assert/strict');
const test = require('node:test');
const eventsRouter = require('../src/modules/events/routes/events.routes');
const {
    validateCreateEvent,
    validateEventId,
    validateSearchQuery
} = require('../src/modules/events/routes/events.validation');

function invokeMiddleware(middleware, request) {
    const response = {
        statusCode: 200,
        body: undefined,
        status(statusCode) {
            this.statusCode = statusCode;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
    let nextCalled = false;

    middleware(request, response, () => {
        nextCalled = true;
    });

    return { request, response, nextCalled };
}

const validEvent = {
    title: 'Event title',
    category: 'CONFERENCE',
    city: 'Casablanca',
    eventDate: '2027-03-15T10:00:00.000Z',
    price: 100,
    capacity: 50
};

test('search validation trims strings and applies pagination defaults', () => {
    const result = invokeMiddleware(validateSearchQuery, {
        query: { q: '  conference  ', category: 'CONFERENCE' }
    });

    assert.equal(result.nextCalled, true);
    assert.equal(result.request.validatedQuery.q, 'conference');
    assert.equal(result.request.validatedQuery.page, 1);
    assert.equal(result.request.validatedQuery.limit, 10);
});

test('invalid search parameters return HTTP 400 with invalid field names', () => {
    const result = invokeMiddleware(validateSearchQuery, {
        query: {
            city: 'x'.repeat(61),
            category: 'OTHER',
            date: 'not-a-date',
            page: '0'
        }
    });

    assert.equal(result.nextCalled, false);
    assert.equal(result.response.statusCode, 400);
    assert.deepEqual(
        result.response.body.fields.map(({ field }) => field).sort(),
        ['category', 'city', 'date', 'page']
    );
});

test('event details are optional and accepted as an object', () => {
    const withoutDetails = invokeMiddleware(validateCreateEvent, {
        body: { ...validEvent }
    });
    const withDetails = invokeMiddleware(validateCreateEvent, {
        body: { ...validEvent, details: { description: 'Details' } }
    });

    assert.equal(withoutDetails.nextCalled, true);
    assert.equal(withoutDetails.request.validatedBody.details, undefined);
    assert.equal(withDetails.nextCalled, true);
    assert.deepEqual(withDetails.request.validatedBody.details, {
        description: 'Details'
    });
});

test('event validation rejects values outside the PostgreSQL column ranges', () => {
    const result = invokeMiddleware(validateCreateEvent, {
        body: {
            ...validEvent,
            price: 1000000,
            capacity: 2147483648
        }
    });

    assert.equal(result.nextCalled, false);
    assert.equal(result.response.statusCode, 400);
    assert.deepEqual(
        result.response.body.fields.map(({ field }) => field).sort(),
        ['capacity', 'price']
    );
});

test('event ID validation rejects values outside signed PostgreSQL BIGINT', () => {
    const valid = invokeMiddleware(validateEventId, {
        params: { id: '9223372036854775807' }
    });
    const invalid = invokeMiddleware(validateEventId, {
        params: { id: '9223372036854775808' }
    });

    assert.equal(valid.nextCalled, true);
    assert.equal(invalid.nextCalled, false);
    assert.equal(invalid.response.statusCode, 400);
});

test('static Events routes precede the dynamic ID route', () => {
    const paths = eventsRouter.stack
        .filter((layer) => layer.route)
        .map((layer) => layer.route.path);
    const idRoute = paths.indexOf('/:id');

    assert.ok(paths.indexOf('/categories') < idRoute);
    assert.ok(paths.indexOf('/mine') < idRoute);
});
