package main

import (
	"sync"
	"testing"
	"time"
)

func TestConcurrentTransfers(t *testing.T) {
	a := &Account{balance: 1000, name: "A"}
	b := &Account{balance: 1000, name: "B"}

	done := make(chan bool, 1)
	go func() {
		var wg sync.WaitGroup
		wg.Add(2)
		go func() {
			defer wg.Done()
			for i := 0; i < 500; i++ {
				transfer(a, b, 1)
			}
		}()
		go func() {
			defer wg.Done()
			for i := 0; i < 500; i++ {
				transfer(b, a, 1)
			}
		}()
		wg.Wait()
		done <- true
	}()

	select {
	case <-done:
		// Success - no deadlock
		total := a.balance + b.balance
		if total != 2000 {
			t.Errorf("Money leaked: total=%d, expected 2000", total)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("Deadlock detected: test timed out after 5 seconds")
	}
}

func TestTransferInsufficientFunds(t *testing.T) {
	a := &Account{balance: 10, name: "A"}
	b := &Account{balance: 0, name: "B"}
	err := transfer(a, b, 100)
	if err == nil {
		t.Error("Expected insufficient funds error")
	}
}

func TestTransferBasic(t *testing.T) {
	a := &Account{balance: 100, name: "A"}
	b := &Account{balance: 50, name: "B"}
	err := transfer(a, b, 30)
	if err != nil {
		t.Fatalf("Unexpected error: %v", err)
	}
	if a.balance != 70 || b.balance != 80 {
		t.Errorf("Wrong balances: A=%d B=%d", a.balance, b.balance)
	}
}
