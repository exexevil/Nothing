CXX ?= g++
CXXFLAGS ?= -std=c++20 -O2 -Wall -Wextra -Wpedantic -Iinclude
BUILD_DIR := build

CORE_SRCS := src/dsp_engine.cpp src/library_db.cpp src/player_core.cpp
CORE_OBJS := $(BUILD_DIR)/dsp_engine.o $(BUILD_DIR)/library_db.o $(BUILD_DIR)/player_core.o

.PHONY: all test clean

all: $(BUILD_DIR)/xedo $(BUILD_DIR)/xedo_tests

$(BUILD_DIR):
	mkdir -p $(BUILD_DIR)

$(BUILD_DIR)/dsp_engine.o: src/dsp_engine.cpp include/xedo/dsp_engine.hpp include/xedo/types.hpp | $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) -c $< -o $@

$(BUILD_DIR)/library_db.o: src/library_db.cpp include/xedo/library_db.hpp include/xedo/types.hpp | $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) -c $< -o $@

$(BUILD_DIR)/player_core.o: src/player_core.cpp include/xedo/player_core.hpp include/xedo/dsp_engine.hpp include/xedo/library_db.hpp include/xedo/types.hpp | $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) -c $< -o $@

$(BUILD_DIR)/xedo: src/main.cpp $(CORE_OBJS)
	$(CXX) $(CXXFLAGS) $^ -o $@

$(BUILD_DIR)/xedo_tests: tests/test_xedo.cpp $(CORE_OBJS)
	$(CXX) $(CXXFLAGS) $^ -o $@

test: $(BUILD_DIR)/xedo $(BUILD_DIR)/xedo_tests
	./$(BUILD_DIR)/xedo_tests
	./$(BUILD_DIR)/xedo --test

clean:
	rm -rf $(BUILD_DIR)
