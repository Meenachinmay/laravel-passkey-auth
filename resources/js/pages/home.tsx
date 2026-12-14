import { Avatar, Badge, Box, Button, Card, Container, Heading, HStack, Icon, Stack, Text } from '@chakra-ui/react';
import { Head, router, usePage } from '@inertiajs/react';
import { KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { PasskeyItem } from '@/types/global';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function formatDate(value: string | null): string {
    return value ? dateFormat.format(new Date(value)) : 'Never';
}

export default function Home({ passkeys }: { passkeys: PasskeyItem[] }) {
    const { appName, auth } = usePage().props;
    const user = auth.user!;
    const [loggingOut, setLoggingOut] = useState(false);

    function logout() {
        router.post('/logout', {}, { onStart: () => setLoggingOut(true), onFinish: () => setLoggingOut(false) });
    }

    return (
        <>
            <Head title="Home" />

            <Box as="header" bg="bg" borderBottomWidth="1px">
                <Container maxW="4xl" py="3">
                    <HStack justify="space-between">
                        <HStack gap="2">
                            <Icon color="teal.fg" boxSize="5">
                                <KeyRound />
                            </Icon>
                            <Text fontWeight="semibold">{appName}</Text>
                        </HStack>

                        <HStack gap="3">
                            <Avatar.Root size="sm" colorPalette="teal">
                                <Avatar.Fallback name={user.name} />
                            </Avatar.Root>
                            <Button variant="outline" size="sm" onClick={logout} loading={loggingOut}>
                                <LogOut /> Log out
                            </Button>
                        </HStack>
                    </HStack>
                </Container>
            </Box>

            <Container maxW="4xl" py="10">
                <Stack gap="6">
                    <Card.Root>
                        <Card.Body gap="2">
                            <Heading size="2xl">Welcome, {user.name}!</Heading>
                            <Text color="fg.muted">
                                You're signed in as <strong>{user.email}</strong> with a passkey. No password involved.
                            </Text>
                        </Card.Body>
                    </Card.Root>

                    <Card.Root>
                        <Card.Header>
                            <Card.Title>Your passkeys</Card.Title>
                            <Card.Description>Passkeys that can sign in to this account.</Card.Description>
                        </Card.Header>
                        <Card.Body>
                            <Stack gap="3">
                                {passkeys.map((passkey) => (
                                    <HStack key={passkey.id} gap="4" p="4" borderWidth="1px" borderRadius="lg" align="start">
                                        <Icon color="teal.fg" boxSize="6" mt="1">
                                            <ShieldCheck />
                                        </Icon>
                                        <Stack gap="1" flex="1">
                                            <HStack gap="2" wrap="wrap">
                                                <Text fontWeight="medium">{passkey.name}</Text>
                                                {passkey.authenticator && (
                                                    <Badge colorPalette="teal" variant="subtle">
                                                        {passkey.authenticator}
                                                    </Badge>
                                                )}
                                            </HStack>
                                            <Text textStyle="sm" color="fg.muted">
                                                Created {formatDate(passkey.createdAt)} · Last used {formatDate(passkey.lastUsedAt)}
                                            </Text>
                                        </Stack>
                                    </HStack>
                                ))}
                            </Stack>
                        </Card.Body>
                    </Card.Root>
                </Stack>
            </Container>
        </>
    );
}
