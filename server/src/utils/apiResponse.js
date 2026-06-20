// Consistent JSON response shape: { success, data, message }.

export function ok(res, data = null, message = 'OK', status = 200) {
  return res.status(status).json({ success: true, data, message });
}

export function created(res, data = null, message = 'Created') {
  return res.status(201).json({ success: true, data, message });
}

export function fail(res, message = 'Error', status = 400, data = null) {
  return res.status(status).json({ success: false, data, message });
}

// Helper to wrap paginated list payloads consistently.
export function paginated(res, items, { page, limit, total }, message = 'OK') {
  return res.status(200).json({
    success: true,
    message,
    data: {
      items,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
}
