
export const eventsMock = [
  {
    id: 1,
    organizerId: 2,
    title: "Formation en cybersécurité",
    category: "TRAINING",
    city: "Casablanca",
    eventDate: "2027-03-15T10:00:00.000Z",
    price: 0,
    capacity: 100,
    availableSeats: 75,
    status: "PUBLISHED"
  },
  {
    id: 2,
    organizerId: 2,
    title: "Conférence Intelligence Artificielle",
    category: "CONFERENCE",
    city: "Rabat",
    eventDate: "2027-04-10T09:00:00.000Z",
    price: 150,
    capacity: 200,
    availableSeats: 120,
    status: "PUBLISHED"
  },
  {
    id: 3,
    organizerId: 3,
    title: "Atelier Développement Web",
    category: "WORKSHOP",
    city: "Marrakech",
    eventDate: "2027-04-20T14:00:00.000Z",
    price: 100,
    capacity: 50,
    availableSeats: 0,
    status: "PUBLISHED"
  },
  {
    id: 4,
    organizerId: 3,
    title: "Festival culturel marocain",
    category: "CULTURAL",
    city: "Fès",
    eventDate: "2027-05-05T09:00:00.000Z",
    price: 50,
    capacity: 300,
    availableSeats: 250,
    status: "PUBLISHED"
  },
  {
    id: 5,
    organizerId: 4,
    title: "Workshop Cloud Computing",
    category: "WORKSHOP",
    city: "Tanger",
    eventDate: "2027-05-15T10:00:00.000Z",
    price: 200,
    capacity: 40,
    availableSeats: 15,
    status: "PUBLISHED"
  },
  {
    id: 6,
    organizerId: 4,
    title: "Journée sportive universitaire",
    category: "SPORT",
    city: "Agadir",
    eventDate: "2027-06-01T09:00:00.000Z",
    price: 0,
    capacity: 150,
    availableSeats: 90,
    status: "PUBLISHED"
  },
  {
    id: 7,
    organizerId: 2,
    title: "Formation Python",
    category: "TRAINING",
    city: "Agadir",
    eventDate: "2027-06-10T10:00:00.000Z",
    price: 120,
    capacity: 60,
    availableSeats: 30,
    status: "PUBLISHED"
  },
  {
    id: 8,
    organizerId: 3,
    title: "Concert de musique",
    category: "CONCERT",
    city: "Rabat",
    eventDate: "2027-07-01T10:00:00.000Z",
    price: 80,
    capacity: 100,
    availableSeats: 45,
    status: "PUBLISHED"
  },
  {
    id: 9,
    organizerId: 4,
    title: "Atelier Réseaux informatiques",
    category: "WORKSHOP",
    city: "Casablanca",
    eventDate: "2027-07-15T09:00:00.000Z",
    price: 60,
    capacity: 80,
    availableSeats: 80,
    status: "CANCELLED"
  },
  {
    id: 10,
    organizerId: 2,
    title: "Salon Digital Maroc",
    category: "CONFERENCE",
    city: "Marrakech",
    eventDate: "2027-08-01T09:00:00.000Z",
    price: 100,
    capacity: 250,
    availableSeats: 200,
    status: "CANCELLED"
  }
];

// Récupérer tous les événements
export const getAllEvents = () => {
  return eventsMock;
};

// Récupérer un événement par son ID
export const getEventById = (id) => {
  return eventsMock.find(event => event.id === Number(id)) || null;
};
