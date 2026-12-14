import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react';

const config = defineConfig({
    globalCss: {
        body: {
            bg: 'bg.subtle',
            color: 'fg',
        },
    },
});

export const system = createSystem(defaultConfig, config);
