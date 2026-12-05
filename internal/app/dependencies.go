package app

import (
	"errors"
	"fmt"
	"reflect"

	"mk-pos/internal/service"
)

var ErrMissingDependency = errors.New("required service dependency is missing")

type Dependencies struct {
	Identity   service.IdentityService
	MasterData service.MasterDataService
}

func NewDependencies(identity service.IdentityService, masterData service.MasterDataService) (*Dependencies, error) {
	if isNilDependency(identity) {
		return nil, fmt.Errorf("%w: identity service", ErrMissingDependency)
	}
	if isNilDependency(masterData) {
		return nil, fmt.Errorf("%w: master data service", ErrMissingDependency)
	}
	return &Dependencies{Identity: identity, MasterData: masterData}, nil
}

func isNilDependency(value any) bool {
	if value == nil {
		return true
	}
	reflected := reflect.ValueOf(value)
	switch reflected.Kind() {
	case reflect.Chan, reflect.Func, reflect.Interface, reflect.Map, reflect.Pointer, reflect.Slice:
		return reflected.IsNil()
	default:
		return false
	}
}
