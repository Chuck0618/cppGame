CXX ?= g++
CPPFLAGS := -Ithird_party -Ithird_party/include
CXXFLAGS := -std=c++17 -O3 -DNDEBUG -Wall -Wextra -Wpedantic -pthread
LDLIBS ?= -l:libsqlite3.so.0
TARGET := build/cppgame
SOURCES := src/main.cpp src/game.cpp
HEADERS := src/game.hpp third_party/httplib.h third_party/json.hpp

.PHONY: all run test clean
all: $(TARGET)

$(TARGET): $(SOURCES) $(HEADERS)
	mkdir -p build
	$(CXX) $(CPPFLAGS) $(CXXFLAGS) $(SOURCES) -o $(TARGET).tmp $(LDLIBS)
	mv $(TARGET).tmp $(TARGET)

run: $(TARGET)
	./$(TARGET) public 8080

test: $(TARGET)
	bash tests/smoke.sh

clean:
	rm -f $(TARGET)
