import { ChakraProvider } from '@chakra-ui/react';
import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/toaster';
import { system } from '@/theme';

const appName = import.meta.env.VITE_APP_NAME || 'Passkey App';

createInertiaApp({
    title: (title) => (title ? `${title} · ${appName}` : appName),
    // Resolved by the @inertiajs/vite plugin: Inertia::render('auth/login') -> ./pages/auth/login.tsx
    pages: './pages',
    withApp: (app) => (
        <ChakraProvider value={system}>
            {app}
            <Toaster />
        </ChakraProvider>
    ),
    progress: {
        color: '#0d9488',
    },
});
