import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

/**
 * Entity Type Distribution API route - routes through centralized proxy for BFF pattern
 * All token handling is done by the proxy, ensuring sessionId never exposed to client
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const searchParams = request.nextUrl.searchParams;
    const partnerId = searchParams.get('partnerId');
    
    // Build proxy URL - proxy will handle token injection and refresh
    const proxyPath = `/api/proxy/api/v1/projections/entity-type-distribution${partnerId ? `?partnerId=${partnerId}` : ''}`;
    const proxyUrl = new URL(proxyPath, request.url);
    
    // Prepare headers
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    // Add user identification headers (proxy will inject token from Redis)
    if (session?.user) {
      const user = session.user as any;
      if (user.email) headers['X-User-Email'] = user.email;
      if (user.name) headers['X-User-Name'] = user.name;
      if (user.id) headers['X-User-Id'] = user.id;
      if (user.role) headers['X-User-Role'] = user.role;
    }
    
    // Forward request through proxy (proxy handles token from httpOnly cookie)
    const response = await fetch(proxyUrl.toString(), {
      method: 'GET',
      headers,
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Entity type distribution API error: ${response.status} ${response.statusText}`, errorText);
      return NextResponse.json(
        { error: `API request failed: ${response.status} ${response.statusText}`, details: errorText },
        { status: response.status }
      );
    }

    const data = await response.json();
    
    // Map backend format to frontend format
    // Backend returns: [{ name: "Individual", value: 0 }, ...]
    // Frontend expects: [{ type: "Individual", count: 0 }, ...]
    const mappedData = Array.isArray(data) ? data.map((item: any) => ({
      type: item.name,
      count: item.value ?? 0
    })) : [];
    
    return NextResponse.json(mappedData);
  } catch (error) {
    console.error('Entity type distribution API proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch entity type distribution', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

