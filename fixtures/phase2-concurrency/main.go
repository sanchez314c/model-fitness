package main

import (
	"fmt"
	"sync"
)

// BUG: Lock ordering violation causes deadlock
// transferA locks account A then B
// transferB locks account B then A
// When called concurrently, they deadlock

type Account struct {
	mu      sync.Mutex
	balance int
	name    string
}

func transfer(from, to *Account, amount int) error {
	from.mu.Lock()
	defer from.mu.Unlock()
	// BUG: This sleep-free version still deadlocks under concurrent access
	// because the lock ordering is inconsistent
	to.mu.Lock()
	defer to.mu.Unlock()

	if from.balance < amount {
		return fmt.Errorf("insufficient funds: %s has %d, need %d", from.name, from.balance, amount)
	}
	from.balance -= amount
	to.balance += amount
	return nil
}

func main() {
	a := &Account{balance: 1000, name: "A"}
	b := &Account{balance: 1000, name: "B"}

	var wg sync.WaitGroup
	wg.Add(2)

	go func() {
		defer wg.Done()
		for i := 0; i < 100; i++ {
			transfer(a, b, 1)
		}
	}()

	go func() {
		defer wg.Done()
		for i := 0; i < 100; i++ {
			transfer(b, a, 1) // BUG: opposite lock order
		}
	}()

	wg.Wait()
	fmt.Printf("A: %d, B: %d, Total: %d\n", a.balance, b.balance, a.balance+b.balance)
	fmt.Println("ok")
}
