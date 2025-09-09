import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import { Container, Row, Col, Card, Button, Image } from 'react-bootstrap'
import Menu from './Components/Menu.jsx' 
import './App.css'


export default function App() {
  const [showMenu, setShowMenu] = useState(false)

  return (
    <Container className="py-4"> 

      {/* Demo card */}
      {/* Hard-centered card */}
      <div className="center-absolute">
        <div className="center-card">
          <Card className="shadow-sm w-100">
            <Card.Body className="text-center">
              <Card.Title>Menu Example</Card.Title>
              <Card.Text className="text-body-secondary">
                Tap the green button on the bottom left to open the menu.
              </Card.Text>
            </Card.Body>
          </Card>
        </div>
      </div>



      {/* Floating Action Button (bottom-right) */}
      <Button
        variant="success"
        className="fab"
        onClick={() => setShowMenu(true)}
      >
        💚
      </Button>

      {/* Tinder-like menu modal */}
      <Menu show={showMenu} onHide={() => setShowMenu(false)} />
    </Container>
  )
}