import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Flex,
  Heading,
  HStack,
  Input,
  NativeSelect,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
} from "@chakra-ui/react";

const API_BASE = "http://localhost:3001/api";

const PROFILES = [
  {
    role: "TRESORIERE",
    nom: "Mariama Sow",
    label: "Trésorière — Mariama Sow",
    color: "teal",
    description: "Saisie des cotisations, consultation du solde global et du journal d'audit.",
  },
  {
    role: "PRESIDENTE",
    nom: "Aminata Fall",
    label: "Présidente — Aminata Fall",
    color: "purple",
    description: "Supervision de la caisse, consultation globale et journal d'audit (lecture seule).",
  },
  {
    role: "MEMBRE",
    nom: "Awa Diallo",
    label: "Membre — Awa Diallo",
    color: "blue",
    description: "Consultation de votre solde personnel et de vos propres cotisations uniquement.",
  },
];

export default function App() {
  const [profile, setProfile] = useState(PROFILES[0]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [dashboard, setDashboard] = useState(null);
  const [membres, setMembres] = useState([]);
  const [epargnes, setEpargnes] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [membre, setMembre] = useState("Awa Diallo");
  const [montant, setMontant] = useState("");
  const [referenceRecu, setReferenceRecu] = useState("");
  const [libelle, setLibelle] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const authHeaders = {
    "x-user-role": profile.role,
    "x-user-name": profile.nom,
  };

  async function loadData() {
    try {
      const [dashRes, memRes, epRes] = await Promise.all([
        fetch(`${API_BASE}/dashboard`, { headers: authHeaders }),
        fetch(`${API_BASE}/membres`, { headers: authHeaders }),
        fetch(`${API_BASE}/epargnes`, { headers: authHeaders }),
      ]);

      const dashJson = await dashRes.json();
      const memJson = await memRes.json();
      const epJson = await epRes.json();

      if (dashJson.success) setDashboard(dashJson.data);
      if (memJson.success) setMembres(memJson.data);
      if (epJson.success) setEpargnes(epJson.data);

      if (profile.role !== "MEMBRE") {
        const auditRes = await fetch(`${API_BASE}/audit`, { headers: authHeaders });
        const auditJson = await auditRes.json();
        setAuditLogs(auditJson.success ? auditJson.data : []);
      } else {
        setAuditLogs([]);
        if (activeTab === "audit") setActiveTab("dashboard");
      }
    } catch {
      setFeedback({ type: "error", text: "Impossible de joindre le serveur backend." });
    }
  }

  useEffect(() => {
    loadData();
    setFeedback(null);
  }, [profile]);

  const filteredEpargnes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return epargnes;
    return epargnes.filter(
      (ep) =>
        ep.membre.toLowerCase().includes(q) ||
        ep.referenceRecu.toLowerCase().includes(q) ||
        (ep.libelle || "").toLowerCase().includes(q)
    );
  }, [epargnes, searchTerm]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await fetch(`${API_BASE}/epargnes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify({
          membre,
          montant: Number(montant),
          referenceRecu,
          libelle,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: `Erreur ${res.status} : ${json.error}` });
        return;
      }

      setFeedback({
        type: "success",
        text: `Cotisation de ${json.data.montant.toLocaleString("fr-FR")} FCFA enregistrée pour ${json.data.membre} (${json.data.referenceRecu}).`,
      });
      setMontant("");
      setReferenceRecu("");
      setLibelle("");
      loadData();
    } catch {
      setFeedback({ type: "error", text: "Erreur réseau lors de l'enregistrement." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Box minH="100vh" bg="gray.50">
      {/* Top Navbar */}
      <Box bg="teal.700" color="white" py={5} shadow="sm">
        <Container maxW="1040px" mx="auto" px={{ base: 4, md: 8 }}>
          <Flex justify="space-between" align="center" wrap="wrap" gap={4}>
            <Box>
              <HStack gap={3}>
                <Heading size="xl" letterSpacing="tight">
                  Femmes Espoir
                </Heading>
                <Badge colorPalette="teal" variant="solid" bg="teal.900" px={2.5} py={1} borderRadius="full">
                  Caisse Sociale
                </Badge>
              </HStack>
              <Text color="teal.100" fontSize="sm" mt={1}>
                Gestion transparente et sécurisée des cotisations d'épargne
              </Text>
            </Box>

            <Box minW="280px" bg="white" color="gray.800" p={2.5} borderRadius="lg" shadow="xs">
              <Text fontSize="xs" fontWeight="bold" color="gray.500" mb={1}>
                PROFIL ACTIF (MODE DÉMO)
              </Text>
              <NativeSelect.Root size="sm">
                <NativeSelect.Field
                  value={profile.role}
                  onChange={(e) => {
                    const found = PROFILES.find((p) => p.role === e.target.value);
                    if (found) setProfile(found);
                  }}
                >
                  {PROFILES.map((p) => (
                    <option key={p.role} value={p.role}>
                      {p.label}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
          </Flex>
        </Container>
      </Box>

      <Container maxW="1040px" mx="auto" px={{ base: 4, md: 8 }} py={6}>
        <Stack gap={6}>
          {/* Role info banner */}
          <Alert.Root status="info" variant="subtle" borderRadius="lg">
            <Alert.Indicator />
            <Box>
              <Alert.Title fontSize="sm">
                Connectée en tant que {profile.nom} ({profile.role})
              </Alert.Title>
              <Alert.Description fontSize="xs" color="gray.600">
                {profile.description}
              </Alert.Description>
            </Box>
          </Alert.Root>

          {/* KPIs */}
          {dashboard && (
            <SimpleGrid columns={{ base: 1, sm: 2, lg: profile.role === "MEMBRE" ? 4 : 3 }} gap={4}>
              <Card.Root bg="white" borderRadius="xl" shadow="xs" borderLeft="4px solid" borderLeftColor="teal.500">
                <Card.Body>
                  <Text fontSize="xs" textTransform="uppercase" color="gray.500" fontWeight="bold">
                    Solde global de la caisse
                  </Text>
                  <Heading size="xl" color="gray.800" mt={2}>
                    {dashboard.soldeGlobal.toLocaleString("fr-FR")} <Text as="span" fontSize="md" color="gray.500">FCFA</Text>
                  </Heading>
                </Card.Body>
              </Card.Root>

              {profile.role === "MEMBRE" && dashboard.soldePersonnel !== undefined && (
                <Card.Root bg="teal.50" borderRadius="xl" shadow="xs" borderLeft="4px solid" borderLeftColor="teal.600">
                  <Card.Body>
                    <Text fontSize="xs" textTransform="uppercase" color="teal.700" fontWeight="bold">
                      Mon solde personnel
                    </Text>
                    <Heading size="xl" color="teal.800" mt={2}>
                      {dashboard.soldePersonnel.toLocaleString("fr-FR")} <Text as="span" fontSize="md" color="teal.600">FCFA</Text>
                    </Heading>
                  </Card.Body>
                </Card.Root>
              )}

              <Card.Root bg="white" borderRadius="xl" shadow="xs" borderLeft="4px solid" borderLeftColor="blue.500">
                <Card.Body>
                  <Text fontSize="xs" textTransform="uppercase" color="gray.500" fontWeight="bold">
                    Cotisations enregistrées
                  </Text>
                  <Heading size="xl" color="gray.800" mt={2}>
                    {dashboard.nombreCotisations}
                  </Heading>
                </Card.Body>
              </Card.Root>

              <Card.Root bg="white" borderRadius="xl" shadow="xs" borderLeft="4px solid" borderLeftColor="purple.500">
                <Card.Body>
                  <Text fontSize="xs" textTransform="uppercase" color="gray.500" fontWeight="bold">
                    Membres actives
                  </Text>
                  <Heading size="xl" color="gray.800" mt={2}>
                    {dashboard.nombreMembresActives}
                  </Heading>
                </Card.Body>
              </Card.Root>
            </SimpleGrid>
          )}

          {/* Navigation Tabs */}
          <Tabs.Root value={activeTab} onValueChange={(e) => setActiveTab(e.value)} variant="enclosed">
            <Tabs.List bg="white" p={1} borderRadius="lg" shadow="xs">
              <Tabs.Trigger value="dashboard">
                {profile.role === "TRESORIERE" ? "Saisie & Aperçu" : "Aperçu"}
              </Tabs.Trigger>
              <Tabs.Trigger value="historique">
                Historique ({epargnes.length})
              </Tabs.Trigger>
              {profile.role !== "MEMBRE" && (
                <Tabs.Trigger value="audit">
                  Journal d'audit ({auditLogs.length})
                </Tabs.Trigger>
              )}
            </Tabs.List>

            {/* Tab 1: Dashboard / Saisie */}
            <Tabs.Content value="dashboard" pt={4}>
              <Stack gap={6}>
                {profile.role === "TRESORIERE" ? (
                  <Card.Root bg="white" borderRadius="xl" shadow="xs">
                    <Card.Header pb={2}>
                      <Heading size="md" color="teal.700">
                        Enregistrer une nouvelle cotisation
                      </Heading>
                      <Text fontSize="sm" color="gray.500">
                        Toute opération validée est immédiatement tracée dans le journal d'audit.
                      </Text>
                    </Card.Header>
                    <Card.Body>
                      <form onSubmit={handleSubmit}>
                        <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} gap={4}>
                          <Box>
                            <Text fontSize="sm" fontWeight="semibold" mb={1.5}>
                              Membre
                            </Text>
                            <NativeSelect.Root>
                              <NativeSelect.Field
                                value={membre}
                                onChange={(e) => setMembre(e.target.value)}
                              >
                                {membres.map((m) => (
                                  <option key={m.id} value={m.nom}>
                                    {m.nom}
                                  </option>
                                ))}
                              </NativeSelect.Field>
                              <NativeSelect.Indicator />
                            </NativeSelect.Root>
                          </Box>

                          <Box>
                            <Text fontSize="sm" fontWeight="semibold" mb={1.5}>
                              Montant (FCFA)
                            </Text>
                            <Input
                              type="number"
                              value={montant}
                              onChange={(e) => setMontant(e.target.value)}
                              placeholder="Ex: 10000"
                              required
                            />
                          </Box>

                          <Box>
                            <Text fontSize="sm" fontWeight="semibold" mb={1.5}>
                              Référence de reçu
                            </Text>
                            <Input
                              type="text"
                              value={referenceRecu}
                              onChange={(e) => setReferenceRecu(e.target.value)}
                              placeholder="Ex: REC-2026-003"
                              required
                            />
                          </Box>

                          <Box>
                            <Text fontSize="sm" fontWeight="semibold" mb={1.5}>
                              Libellé (optionnel)
                            </Text>
                            <Input
                              type="text"
                              value={libelle}
                              onChange={(e) => setLibelle(e.target.value)}
                              placeholder="Cotisation mensuelle"
                            />
                          </Box>
                        </SimpleGrid>

                        <Flex justify="flex-end" mt={5}>
                          <Button type="submit" colorPalette="teal" size="md" loading={submitting}>
                            Valider et enregistrer
                          </Button>
                        </Flex>
                      </form>

                      {feedback && (
                        <Alert.Root
                          status={feedback.type === "success" ? "success" : "error"}
                          mt={4}
                          borderRadius="md"
                        >
                          <Alert.Indicator />
                          <Alert.Title>{feedback.text}</Alert.Title>
                        </Alert.Root>
                      )}
                    </Card.Body>
                  </Card.Root>
                ) : (
                  <Card.Root bg="white" borderRadius="xl" shadow="xs">
                    <Card.Body>
                      <Text color="gray.600" fontSize="sm">
                        Utilisez les onglets ci-dessus pour consulter l'historique des cotisations
                        {profile.role === "PRESIDENTE" ? " et le journal d'audit." : "."}
                      </Text>
                    </Card.Body>
                  </Card.Root>
                )}
              </Stack>
            </Tabs.Content>

            {/* Tab 2: Historique */}
            <Tabs.Content value="historique" pt={4}>
              <Card.Root bg="white" borderRadius="xl" shadow="xs">
                <Card.Header>
                  <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
                    <Heading size="md" color="teal.700">
                      {profile.role === "MEMBRE"
                        ? "Mes cotisations d'épargne"
                        : "Historique complet des cotisations"}
                    </Heading>
                    <Input
                      maxW="280px"
                      size="sm"
                      placeholder="Rechercher membre, reçu, libellé..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </Flex>
                </Card.Header>
                <Card.Body overflowX="auto">
                  {filteredEpargnes.length === 0 ? (
                    <Text color="gray.500" fontSize="sm" py={4} textAlign="center">
                      Aucune cotisation trouvée.
                    </Text>
                  ) : (
                    <Table.Root size="sm" striped>
                      <Table.Header>
                        <Table.Row>
                          <Table.ColumnHeader>Date</Table.ColumnHeader>
                          <Table.ColumnHeader>Membre</Table.ColumnHeader>
                          <Table.ColumnHeader>Montant</Table.ColumnHeader>
                          <Table.ColumnHeader>Référence</Table.ColumnHeader>
                          <Table.ColumnHeader>Libellé</Table.ColumnHeader>
                        </Table.Row>
                      </Table.Header>
                      <Table.Body>
                        {filteredEpargnes.map((ep) => (
                          <Table.Row key={ep.id}>
                            <Table.Cell>{new Date(ep.date).toLocaleDateString("fr-FR")}</Table.Cell>
                            <Table.Cell fontWeight="medium">{ep.membre}</Table.Cell>
                            <Table.Cell fontWeight="bold" color="teal.700">
                              {ep.montant.toLocaleString("fr-FR")} FCFA
                            </Table.Cell>
                            <Table.Cell>
                              <Badge variant="outline" colorPalette="teal">
                                {ep.referenceRecu}
                              </Badge>
                            </Table.Cell>
                            <Table.Cell color="gray.600">{ep.libelle}</Table.Cell>
                          </Table.Row>
                        ))}
                      </Table.Body>
                    </Table.Root>
                  )}
                </Card.Body>
              </Card.Root>
            </Tabs.Content>

            {/* Tab 3: Audit */}
            {profile.role !== "MEMBRE" && (
              <Tabs.Content value="audit" pt={4}>
                <Card.Root bg="white" borderRadius="xl" shadow="xs">
                  <Card.Header>
                    <Heading size="md" color="teal.700">
                      Journal d'audit (immuable)
                    </Heading>
                  </Card.Header>
                  <Card.Body overflowX="auto">
                    <Table.Root size="sm" striped>
                      <Table.Header>
                        <Table.Row>
                          <Table.ColumnHeader>Horodatage</Table.ColumnHeader>
                          <Table.ColumnHeader>Acteur</Table.ColumnHeader>
                          <Table.ColumnHeader>Action</Table.ColumnHeader>
                          <Table.ColumnHeader>Membre</Table.ColumnHeader>
                          <Table.ColumnHeader>Montant</Table.ColumnHeader>
                          <Table.ColumnHeader>Référence</Table.ColumnHeader>
                        </Table.Row>
                      </Table.Header>
                      <Table.Body>
                        {auditLogs.map((log) => (
                          <Table.Row key={log.id}>
                            <Table.Cell>{new Date(log.horodatage).toLocaleString("fr-FR")}</Table.Cell>
                            <Table.Cell>
                              {log.acteur}{" "}
                              <Badge size="xs" colorPalette="gray">
                                {log.roleActeur}
                              </Badge>
                            </Table.Cell>
                            <Table.Cell>{log.action}</Table.Cell>
                            <Table.Cell fontWeight="medium">{log.cibleMembre}</Table.Cell>
                            <Table.Cell fontWeight="bold">
                              {log.montant.toLocaleString("fr-FR")} FCFA
                            </Table.Cell>
                            <Table.Cell>
                              <Badge variant="outline">{log.referenceRecu}</Badge>
                            </Table.Cell>
                          </Table.Row>
                        ))}
                      </Table.Body>
                    </Table.Root>
                  </Card.Body>
                </Card.Root>
              </Tabs.Content>
            )}
          </Tabs.Root>
        </Stack>
      </Container>
    </Box>
  );
}
