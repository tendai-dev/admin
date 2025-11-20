import NextAuth from 'next-auth';
import { authOptions } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

// NextAuth v5 beta - handler returns route handlers
const { handlers } = NextAuth(authOptions);

// Wrap handlers with error logging
const GET = async (req: NextRequest) => {
  try {
    return await handlers.GET(req);
  } catch (error: any) {
    console.error('[NextAuth] GET handler error:', error);
    console.error('[NextAuth] Error details:', {
      message: error?.message,
      stack: error?.stack,
      url: req.url,
    });
    // Re-throw to let NextAuth handle the error response
    throw error;
  }
};

const POST = async (req: NextRequest) => {
  try {
    return await handlers.POST(req);
  } catch (error: any) {
    console.error('[NextAuth] POST handler error:', error);
    console.error('[NextAuth] Error details:', {
      message: error?.message,
      stack: error?.stack,
      url: req.url,
    });
    // Re-throw to let NextAuth handle the error response
    throw error;
  }
};

export { GET, POST };
